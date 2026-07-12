import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import api, { formatApiError } from "@/lib/api";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const [status, setStatus] = useState("verifying");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const token = params.get("token");
    if (!token) { setStatus("error"); setMessage("Missing verification token."); return; }
    api.post(`/auth/verify-email?token=${encodeURIComponent(token)}`).then(() => {
      setStatus("success");
    }).catch((err) => {
      setStatus("error");
      setMessage(formatApiError(err.response?.data?.detail));
    });
  }, [params]);

  return (
    <div className="max-w-md mx-auto px-4 py-24 text-center" data-testid="verify-email-page">
      {status === "verifying" && <p className="text-fm-muted">Verifying your email...</p>}
      {status === "success" && (
        <div data-testid="verify-email-success">
          <h1 className="font-serif text-2xl">Email Verified</h1>
          <p className="text-fm-muted mt-3">Your email address has been verified successfully.</p>
          <Link to="/login" className="inline-block mt-6 bg-fm-ink text-white px-6 py-3 font-semibold hover:bg-fm-accent">Sign In</Link>
        </div>
      )}
      {status === "error" && (
        <div data-testid="verify-email-error">
          <h1 className="font-serif text-2xl">Verification Failed</h1>
          <p className="text-fm-muted mt-3">{message}</p>
        </div>
      )}
    </div>
  );
}
