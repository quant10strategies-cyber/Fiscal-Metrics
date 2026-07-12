import { useState } from "react";
import api from "@/lib/api";
import { toast } from "sonner";
import { UploadCloud } from "lucide-react";

export default function MediaUploadField({ label, value, onChange, accept = ".jpg,.jpeg,.png,.webp", protected: isProtected = false, testId }) {
  const [busy, setBusy] = useState(false);

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    const form = new FormData();
    form.append("file", file);
    form.append("protected", isProtected ? "true" : "false");
    try {
      const { data } = await api.post("/media/upload", form, { headers: { "Content-Type": "multipart/form-data" } });
      onChange(data.id);
      toast.success(`${label} uploaded.`);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-fm-muted">{label}</label>
      <div className="flex items-center gap-3 mt-2">
        <label className="flex items-center gap-2 border border-fm-borderLight px-3 py-2 text-sm cursor-pointer hover:border-fm-ink bg-white">
          <UploadCloud size={14} /> {busy ? "Uploading..." : "Choose File"}
          <input type="file" data-testid={testId} accept={accept} onChange={upload} className="hidden" />
        </label>
        {value && <span className="text-xs text-fm-muted">Uploaded (id: {value.slice(0, 8)}...)</span>}
      </div>
    </div>
  );
}
