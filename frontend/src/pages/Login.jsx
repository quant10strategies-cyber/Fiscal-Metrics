import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth, formatApiError } from "@/context/AuthContext";
import SEO from "@/components/seo/SEO";
import { toast } from "sonner";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [tempToken, setTempToken] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { login, mfaLoginVerify } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from?.pathname || new URLSearchParams(location.search).get("redirect") || "/account";

  const postLoginRedirect = (result) => {
    if (result.role && result.role !== "user" && redirectTo === "/account") {
      navigate("/admin");
    } else {
      navigate(redirectTo);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (tempToken) {
        const result = await mfaLoginVerify(tempToken, mfaCode);
        postLoginRedirect(result);
        return;
      }
      const result = await login(email, password);
      if (result.mfa_required) {
        setTempToken(result.temp_token);
      } else {
        postLoginRedirect(result);
      }
    } catch (err) {
      setError(formatApiError(err.response?.data?.detail));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-20" data-testid="login-page">
      <SEO title="Sign In" noindex canonical="/login" />
      <h1 className="font-serif text-3xl mb-8">Sign In</h1>
      <form onSubmit={submit} className="bg-white border border-fm-borderLight p-8 grid gap-4" data-testid="login-form">
        {!tempToken ? (
          <>
            <div>
              <label className="text-xs uppercase tracking-widest text-fm-muted">Email</label>
              <input data-testid="login-email-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest text-fm-muted">Password</label>
              <input data-testid="login-password-input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
            </div>
            <Link to="/forgot-password" data-testid="forgot-password-link" className="text-sm text-fm-accent hover:underline self-start">Forgot password?</Link>
          </>
        ) : (
          <div>
            <label className="text-xs uppercase tracking-widest text-fm-muted">Authenticator Code</label>
            <input data-testid="login-mfa-code-input" required value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} placeholder="6-digit code or recovery code" className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
          </div>
        )}
        {error && <p className="text-sm text-fm-accent" data-testid="login-error-message">{error}</p>}
        <button disabled={busy} data-testid="login-submit-button" className="bg-fm-accent text-white font-semibold py-3 hover:bg-fm-accentDark disabled:opacity-60">
          {busy ? "Please wait..." : tempToken ? "Verify Code" : "Sign In"}
        </button>
      </form>
      <p className="text-sm text-fm-muted mt-6 text-center">
        No account? <Link to="/register" data-testid="go-to-register-link" className="text-fm-accent hover:underline">Register</Link>
      </p>
    </div>
  );
}
