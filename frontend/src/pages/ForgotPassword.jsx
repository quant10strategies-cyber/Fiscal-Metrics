import { useState } from "react";
import api, { formatApiError } from "@/lib/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/auth/forgot-password", { email });
      setSent(true);
    } catch (err) {
      setError(formatApiError(err.response?.data?.detail));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-20" data-testid="forgot-password-page">
      <h1 className="font-serif text-3xl mb-8">Forgot Password</h1>
      {sent ? (
        <p className="text-fm-muted" data-testid="forgot-password-sent-message">If an account exists for this email, a reset link has been sent.</p>
      ) : (
        <form onSubmit={submit} className="bg-white border border-fm-borderLight p-8 grid gap-4" data-testid="forgot-password-form">
          <div>
            <label className="text-xs uppercase tracking-widest text-fm-muted">Email</label>
            <input data-testid="forgot-password-email-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
          </div>
          {error && <p className="text-sm text-fm-accent">{error}</p>}
          <button disabled={busy} data-testid="forgot-password-submit-button" className="bg-fm-accent text-white font-semibold py-3 hover:bg-fm-accentDark disabled:opacity-60">
            {busy ? "Sending..." : "Send Reset Link"}
          </button>
        </form>
      )}
    </div>
  );
}
