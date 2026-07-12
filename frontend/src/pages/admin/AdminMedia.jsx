import { useEffect, useState } from "react";
import api from "@/lib/api";
import MediaUploadField from "@/components/admin/MediaUploadField";

export default function AdminMedia() {
  const [media, setMedia] = useState([]);
  const load = () => api.get("/media").then((r) => setMedia(r.data));
  useEffect(() => { load(); }, []);

  return (
    <div data-testid="admin-media-page">
      <h1 className="font-serif text-3xl mb-8">Media Library</h1>
      <div className="bg-white border border-fm-borderLight p-6 mb-8 max-w-sm">
        <MediaUploadField label="Upload New File (JPG, PNG, WebP, PDF)" value="" onChange={load} accept=".jpg,.jpeg,.png,.webp,.pdf" testId="media-library-upload-input" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4" data-testid="media-library-grid">
        {media.map((m) => (
          <div key={m.id} className="bg-white border border-fm-borderLight p-2 text-center" data-testid={`media-item-${m.id}`}>
            {m.kind === "image" && !m.protected ? (
              <img src={`${process.env.REACT_APP_BACKEND_URL}${m.url}`} alt={m.alt_text || m.original_name} className="w-full aspect-square object-cover" />
            ) : (
              <div className="w-full aspect-square bg-fm-bg flex items-center justify-center text-xs text-fm-muted p-2">{m.kind.toUpperCase()}{m.protected && " · Protected"}</div>
            )}
            <p className="text-[10px] text-fm-muted mt-1 truncate">{m.original_name}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
