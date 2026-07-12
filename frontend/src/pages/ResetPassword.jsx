import { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import api, { formatApiError } from "@/lib/api";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/auth/reset-password", { token: params.get("token"), new_password: password });
      navigate("/login");
    } catch (err) {
      setError(formatApiError(err.response?.data?.detail));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-20" data-testid="reset-password-page">
      <h1 className="font-serif text-3xl mb-8">Reset Password</h1>
      <form onSubmit={submit} className="bg-white border border-fm-borderLight p-8 grid gap-4" data-testid="reset-password-form">
        <div>
          <label className="text-xs uppercase tracking-widest text-fm-muted">New Password</label>
          <input data-testid="reset-password-input" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
        </div>
        {error && <p className="text-sm text-fm-accent" data-testid="reset-password-error">{error}</p>}
        <button disabled={busy} data-testid="reset-password-submit-button" className="bg-fm-accent text-white font-semibold py-3 hover:bg-fm-accentDark disabled:opacity-60">
          {busy ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}
