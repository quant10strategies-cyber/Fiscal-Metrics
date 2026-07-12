import os
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Request, Response, Depends, HTTPException
from database import db
from models import RegisterIn, LoginIn, ForgotPasswordIn, ResetPasswordIn, ChangePasswordIn, MfaVerifyIn, MfaLoginVerifyIn, new_id, now_iso
from security_utils import (
    hash_password, verify_password, create_access_token, create_refresh_token, decode_token,
    new_token, hash_token, generate_mfa_secret, mfa_provisioning_uri, verify_totp, generate_recovery_codes,
)
from deps import get_current_user
from email_service import send_verification_email, send_reset_email
from rate_limit import limiter
from audit import log_action

router = APIRouter(prefix="/api/auth", tags=["auth"])

COOKIE_SECURE = os.environ.get("COOKIE_SECURE", "true").lower() == "true"


def set_auth_cookies(response: Response, access_token: str, refresh_token: str):
    response.set_cookie("access_token", access_token, httponly=True, secure=COOKIE_SECURE, samesite="lax", max_age=1800, path="/")
    response.set_cookie("refresh_token", refresh_token, httponly=True, secure=COOKIE_SECURE, samesite="lax", max_age=604800, path="/")


def public_user(user: dict) -> dict:
    return {k: v for k, v in user.items() if k not in ("_id", "password_hash", "mfa_secret", "mfa_recovery_codes", "mfa_secret_pending")}


async def check_lockout(identifier: str):
    doc = await db.login_attempts.find_one({"identifier": identifier})
    if doc and doc.get("locked_until") and doc["locked_until"] > now_iso():
        raise HTTPException(status_code=429, detail="Too many failed attempts. Try again later.")


async def record_failed_attempt(identifier: str):
    doc = await db.login_attempts.find_one({"identifier": identifier})
    count = (doc["count"] + 1) if doc else 1
    update = {"identifier": identifier, "count": count, "last_attempt": now_iso()}
    if count >= 5:
        update["locked_until"] = (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()
        count = 0
        update["count"] = 0
    await db.login_attempts.update_one({"identifier": identifier}, {"$set": update}, upsert=True)


async def clear_attempts(identifier: str):
    await db.login_attempts.delete_one({"identifier": identifier})


@router.post("/register")
@limiter.limit("10/hour")
async def register(request: Request, payload: RegisterIn, response: Response):
    email = payload.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists")
    user = {
        "id": new_id(),
        "name": payload.name.strip(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "role": "user",
        "is_active": True,
        "email_verified": False,
        "mfa_enabled": False,
        "mfa_secret": None,
        "mfa_recovery_codes": [],
        "newsletter_opt_in": False,
        "gstin": "",
        "billing_profile": {},
        "created_at": now_iso(),
    }
    await db.users.insert_one(user)

    token = new_token()
    await db.email_verification_tokens.insert_one({
        "user_id": user["id"], "token_hash": hash_token(token),
        "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=60)),
    })
    base = os.environ.get("SITE_BASE_URL", "")
    await send_verification_email(email, f"{base}/verify-email?token={token}")

    access = create_access_token(user["id"], email, user["role"])
    refresh = create_refresh_token(user["id"])
    set_auth_cookies(response, access, refresh)
    return public_user(user)


@router.post("/verify-email")
@limiter.limit("20/hour")
async def verify_email(request: Request, token: str):
    doc = await db.email_verification_tokens.find_one({"token_hash": hash_token(token)})
    if not doc:
        raise HTTPException(status_code=400, detail="Invalid or expired verification link")
    await db.users.update_one({"id": doc["user_id"]}, {"$set": {"email_verified": True}})
    await db.email_verification_tokens.delete_one({"_id": doc["_id"]})
    return {"detail": "Email verified successfully"}


@router.post("/login")
@limiter.limit("20/15minutes")
async def login(request: Request, payload: LoginIn, response: Response):
    email = payload.email.lower()
    ip = request.client.host if request.client else "unknown"
    identifier = f"{ip}:{email}"
    await check_lockout(identifier)

    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        await record_failed_attempt(identifier)
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if not user.get("is_active", True):
        raise HTTPException(status_code=403, detail="Account is disabled")

    if user.get("mfa_enabled"):
        if not payload.mfa_code:
            temp_payload = {"sub": user["id"], "type": "mfa_pending"}
            import jwt as pyjwt
            from security_utils import get_jwt_secret, JWT_ALGORITHM
            temp_token = pyjwt.encode({**temp_payload, "exp": datetime.now(timezone.utc) + timedelta(minutes=5)}, get_jwt_secret(), algorithm=JWT_ALGORITHM)
            return {"mfa_required": True, "temp_token": temp_token}
        if not verify_totp(user["mfa_secret"], payload.mfa_code) and payload.mfa_code not in user.get("mfa_recovery_codes", []):
            await record_failed_attempt(identifier)
            raise HTTPException(status_code=401, detail="Invalid MFA code")

    await clear_attempts(identifier)
    access = create_access_token(user["id"], email, user["role"])
    refresh = create_refresh_token(user["id"])
    set_auth_cookies(response, access, refresh)
    await log_action(user["id"], "login", "auth", user["id"])
    return public_user(user)


@router.post("/mfa/login-verify")
@limiter.limit("15/15minutes")
async def mfa_login_verify(request: Request, payload: MfaLoginVerifyIn, response: Response):
    try:
        data = decode_token(payload.temp_token)
        if data.get("type") != "mfa_pending":
            raise ValueError()
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    user = await db.users.find_one({"id": data["sub"]})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid session")
    if not verify_totp(user["mfa_secret"], payload.code) and payload.code not in user.get("mfa_recovery_codes", []):
        raise HTTPException(status_code=401, detail="Invalid MFA code")
    access = create_access_token(user["id"], user["email"], user["role"])
    refresh = create_refresh_token(user["id"])
    set_auth_cookies(response, access, refresh)
    return public_user(user)


@router.post("/logout")
async def logout(response: Response, user: dict = Depends(get_current_user)):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"detail": "Logged out"}


@router.get("/me")
async def me(user: dict = Depends(get_current_user)):
    return public_user(user)


@router.post("/refresh")
async def refresh_token_endpoint(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        data = decode_token(token)
        if data.get("type") != "refresh":
            raise ValueError()
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    user = await db.users.find_one({"id": data["sub"]})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    access = create_access_token(user["id"], user["email"], user["role"])
    response.set_cookie("access_token", access, httponly=True, secure=COOKIE_SECURE, samesite="lax", max_age=1800, path="/")
    return {"detail": "refreshed"}


@router.post("/forgot-password")
@limiter.limit("10/hour")
async def forgot_password(request: Request, payload: ForgotPasswordIn):
    email = payload.email.lower()
    user = await db.users.find_one({"email": email})
    if user:
        await db.password_reset_tokens.delete_many({"user_id": user["id"]})
        token = new_token()
        await db.password_reset_tokens.insert_one({
            "user_id": user["id"], "token_hash": hash_token(token),
            "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=60)), "used": False,
        })
        base = os.environ.get("SITE_BASE_URL", "")
        await send_reset_email(email, f"{base}/reset-password?token={token}")
    return {"detail": "If an account exists for this email, a reset link has been sent."}


@router.post("/reset-password")
@limiter.limit("10/hour")
async def reset_password(request: Request, payload: ResetPasswordIn):
    doc = await db.password_reset_tokens.find_one({"token_hash": hash_token(payload.token), "used": False})
    if not doc:
        raise HTTPException(status_code=400, detail="Invalid or expired reset link")
    await db.users.update_one({"id": doc["user_id"]}, {"$set": {"password_hash": hash_password(payload.new_password)}})
    await db.password_reset_tokens.update_one({"_id": doc["_id"]}, {"$set": {"used": True}})
    return {"detail": "Password updated. You can now sign in."}


@router.post("/change-password")
async def change_password(payload: ChangePasswordIn, user: dict = Depends(get_current_user)):
    if not verify_password(payload.current_password, user["password_hash"]):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    await db.users.update_one({"id": user["id"]}, {"$set": {"password_hash": hash_password(payload.new_password)}})
    return {"detail": "Password changed successfully"}


@router.post("/mfa/setup")
async def mfa_setup(user: dict = Depends(get_current_user)):
    secret = generate_mfa_secret()
    await db.users.update_one({"id": user["id"]}, {"$set": {"mfa_secret_pending": secret}})
    uri = mfa_provisioning_uri(secret, user["email"])
    return {"secret": secret, "provisioning_uri": uri}


@router.post("/mfa/enable")
async def mfa_enable(payload: MfaVerifyIn, user: dict = Depends(get_current_user)):
    fresh = await db.users.find_one({"id": user["id"]})
    secret = fresh.get("mfa_secret_pending")
    if not secret or not verify_totp(secret, payload.code):
        raise HTTPException(status_code=400, detail="Invalid code")
    codes = generate_recovery_codes()
    await db.users.update_one({"id": user["id"]}, {"$set": {"mfa_enabled": True, "mfa_secret": secret, "mfa_recovery_codes": codes}, "$unset": {"mfa_secret_pending": ""}})
    await log_action(user["id"], "mfa_enabled", "user", user["id"])
    return {"detail": "MFA enabled", "recovery_codes": codes}


@router.post("/mfa/disable")
async def mfa_disable(payload: ChangePasswordIn, user: dict = Depends(get_current_user)):
    if not verify_password(payload.current_password, user["password_hash"]):
        raise HTTPException(status_code=400, detail="Password confirmation required to disable MFA")
    await db.users.update_one({"id": user["id"]}, {"$set": {"mfa_enabled": False, "mfa_secret": None, "mfa_recovery_codes": []}})
    await log_action(user["id"], "mfa_disabled", "user", user["id"])
    return {"detail": "MFA disabled"}
