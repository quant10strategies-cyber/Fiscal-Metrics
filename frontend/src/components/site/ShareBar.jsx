import { useState } from "react";
import { Linkedin, X as XIcon, Copy, Check } from "lucide-react";
import { toast } from "sonner";

export default function ShareBar({ url, title }) {
  const [copied, setCopied] = useState(false);
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title || "");

  const shareX = () => {
    window.open(`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`, "_blank", "noopener,noreferrer");
  };

  const shareLinkedIn = () => {
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`, "_blank", "noopener,noreferrer");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Link copied to clipboard.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy link.");
    }
  };

  return (
    <div className="flex items-center gap-3 mt-4" data-testid="share-bar">
      <span className="text-xs uppercase tracking-widest text-fm-muted font-semibold">Share</span>
      <button
        onClick={shareX}
        data-testid="share-x-button"
        aria-label="Share on X"
        title="Share on X"
        className="w-8 h-8 flex items-center justify-center border border-fm-borderLight text-fm-ink hover:bg-fm-ink hover:text-white transition-colors"
      >
        <XIcon size={14} />
      </button>
      <button
        onClick={shareLinkedIn}
        data-testid="share-linkedin-button"
        aria-label="Share on LinkedIn"
        title="Share on LinkedIn"
        className="w-8 h-8 flex items-center justify-center border border-fm-borderLight text-fm-ink hover:bg-fm-ink hover:text-white transition-colors"
      >
        <Linkedin size={14} />
      </button>
      <button
        onClick={copyLink}
        data-testid="share-copy-link-button"
        aria-label="Copy link"
        title="Copy link"
        className="w-8 h-8 flex items-center justify-center border border-fm-borderLight text-fm-ink hover:bg-fm-ink hover:text-white transition-colors"
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
      </button>
    </div>
  );
}
