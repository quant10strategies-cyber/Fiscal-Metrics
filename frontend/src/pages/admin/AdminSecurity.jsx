import { useEffect, useState } from "react";
import api, { formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

export default function AdminSecurity() {
  const { user } = useAuth();
  const [setupData, setSetupData] = useState(null);
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const [logs, setLogs] = useState([]);
  const [currentPw, setCurrentPw] = useState("");

  useEffect(() => { api.get("/admin/audit-logs").then((r) => setLogs(r.data)).catch(() => {}); }, []);

  const beginSetup = async () => {
    const { data } = await api.post("/auth/mfa/setup");
    setSetupData(data);
  };
  const enableMfa = async () => {
    try {
      const { data } = await api.post("/auth/mfa/enable", { code });
      setRecoveryCodes(data.recovery_codes);
      toast.success("MFA enabled.");
    } catch (err) { toast.error(formatApiError(err.response?.data?.detail)); }
  };
  const disableMfa = async () => {
    try {
      await api.post("/auth/mfa/disable", { current_password: currentPw, new_password: currentPw });
      toast.success("MFA disabled.");
      setSetupData(null); setRecoveryCodes(null);
    } catch (err) { toast.error(formatApiError(err.response?.data?.detail)); }
  };

  return (
    <div data-testid="admin-security-page" className="max-w-3xl">
      <h1 className="font-serif text-3xl mb-8">Security</h1>

      <div className="bg-white border border-fm-borderLight p-6 mb-8">
        <h2 className="font-serif text-lg mb-3">Two-Factor Authentication (TOTP)</h2>
        {user?.mfa_enabled ? (
          <div>
            <p className="text-sm text-fm-accent font-semibold mb-3">MFA is currently enabled on your account.</p>
            <input type="password" placeholder="Confirm password to disable" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} className="border border-fm-borderLight px-3 py-2 text-sm mr-3" />
            <button onClick={disableMfa} data-testid="disable-mfa-button" className="border border-fm-ink px-4 py-2 text-sm hover:bg-fm-ink hover:text-white">Disable MFA</button>
          </div>
        ) : !setupData ? (
          <button onClick={beginSetup} data-testid="begin-mfa-setup-button" className="bg-fm-accent text-white font-semibold px-5 py-2.5 hover:bg-fm-accentDark">Enable MFA</button>
        ) : (
          <div className="grid gap-3">
            <p className="text-sm">Scan this secret in your authenticator app (e.g. Google Authenticator):</p>
            <code className="bg-fm-bg p-3 text-sm break-all" data-testid="mfa-secret-display">{setupData.secret}</code>
            <input placeholder="Enter 6-digit code" value={code} onChange={(e) => setCode(e.target.value)} data-testid="mfa-enable-code-input" className="border border-fm-borderLight px-3 py-2 text-sm max-w-xs" />
            <button onClick={enableMfa} data-testid="confirm-mfa-enable-button" className="bg-fm-accent text-white font-semibold px-5 py-2.5 hover:bg-fm-accentDark self-start">Confirm & Enable</button>
            {recoveryCodes && (
              <div className="bg-fm-bg p-4 text-sm" data-testid="mfa-recovery-codes">
                <p className="font-semibold mb-2">Save these recovery codes:</p>
                <ul className="grid grid-cols-2 gap-1 font-mono text-xs">{recoveryCodes.map((c) => <li key={c}>{c}</li>)}</ul>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="bg-white border border-fm-borderLight p-6">
        <h2 className="font-serif text-lg mb-4">Audit Logs</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-left border-b border-fm-borderLight text-xs uppercase text-fm-muted"><th className="py-2">Action</th><th className="py-2">Resource</th><th className="py-2">Date</th></tr></thead>
          <tbody>
            {logs.slice(0, 30).map((l) => (
              <tr key={l.id} className="border-b border-fm-borderLight" data-testid={`audit-log-${l.id}`}>
                <td className="py-2">{l.action}</td><td className="py-2">{l.resource_type}</td><td className="py-2">{new Date(l.created_at).toLocaleString("en-IN")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
