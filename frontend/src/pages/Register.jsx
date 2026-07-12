import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth, formatApiError } from "@/context/AuthContext";
import SEO from "@/components/seo/SEO";

export default function Register() {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { register } = useAuth();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register(form.name, form.email, form.password);
      navigate("/account");
    } catch (err) {
      setError(formatApiError(err.response?.data?.detail));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-20" data-testid="register-page">
      <SEO title="Register" noindex canonical="/register" />
      <h1 className="font-serif text-3xl mb-8">Create Account</h1>
      <form onSubmit={submit} className="bg-white border border-fm-borderLight p-8 grid gap-4" data-testid="register-form">
        <div>
          <label className="text-xs uppercase tracking-widest text-fm-muted">Full Name</label>
          <input data-testid="register-name-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
        </div>
        <div>
          <label className="text-xs uppercase tracking-widest text-fm-muted">Email</label>
          <input data-testid="register-email-input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
        </div>
        <div>
          <label className="text-xs uppercase tracking-widest text-fm-muted">Password</label>
          <input data-testid="register-password-input" type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
          <p className="text-xs text-fm-muted mt-1">Minimum 8 characters.</p>
        </div>
        {error && <p className="text-sm text-fm-accent" data-testid="register-error-message">{error}</p>}
        <button disabled={busy} data-testid="register-submit-button" className="bg-fm-accent text-white font-semibold py-3 hover:bg-fm-accentDark disabled:opacity-60">
          {busy ? "Creating..." : "Create Account"}
        </button>
      </form>
      <p className="text-sm text-fm-muted mt-6 text-center">
        Already have an account? <Link to="/login" data-testid="go-to-login-link" className="text-fm-accent hover:underline">Sign In</Link>
      </p>
    </div>
  );
}
