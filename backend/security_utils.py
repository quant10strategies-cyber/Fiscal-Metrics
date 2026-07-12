import os
import bcrypt
import jwt
import secrets
import hmac
import hashlib
import base64
import json
import pyotp
from datetime import datetime, timezone, timedelta

JWT_ALGORITHM = "HS256"


def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]


def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "type": "access",
        "exp": datetime.now(timezone.utc) + timedelta(minutes=30),
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "type": "refresh",
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def decode_token(token: str) -> dict:
    return jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])


def new_token(nbytes: int = 32) -> str:
    return secrets.token_urlsafe(nbytes)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


# --- TOTP MFA ---
def generate_mfa_secret() -> str:
    return pyotp.random_base32()


def mfa_provisioning_uri(secret: str, email: str) -> str:
    return pyotp.totp.TOTP(secret).provisioning_uri(name=email, issuer_name="Fiscal Metrics")


def verify_totp(secret: str, code: str) -> bool:
    try:
        return pyotp.TOTP(secret).verify(code, valid_window=1)
    except Exception:
        return False


def generate_recovery_codes(count: int = 8) -> list:
    return [secrets.token_hex(4) for _ in range(count)]


# --- Signed short-lived download tokens (HMAC, unpredictable, scoped, expiring) ---
def get_signing_secret() -> str:
    return os.environ["DOWNLOAD_SIGNING_SECRET"]


def create_signed_download_token(media_id: str, user_id: str, report_id: str, ttl_seconds: int = 300) -> str:
    payload = {
        "media_id": media_id,
        "user_id": user_id,
        "report_id": report_id,
        "exp": int((datetime.now(timezone.utc) + timedelta(seconds=ttl_seconds)).timestamp()),
        "nonce": secrets.token_urlsafe(8),
    }
    raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    body = base64.urlsafe_b64encode(raw).decode("utf-8")
    sig = hmac.new(get_signing_secret().encode("utf-8"), body.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{body}.{sig}"


def verify_signed_download_token(token: str) -> dict:
    try:
        body, sig = token.split(".")
    except ValueError:
        raise ValueError("Malformed token")
    expected_sig = hmac.new(get_signing_secret().encode("utf-8"), body.encode("utf-8"), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected_sig):
        raise ValueError("Invalid signature")
    raw = base64.urlsafe_b64decode(body.encode("utf-8"))
    payload = json.loads(raw)
    if payload["exp"] < int(datetime.now(timezone.utc).timestamp()):
        raise ValueError("Token expired")
    return payload
