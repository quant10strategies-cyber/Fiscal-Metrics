const STYLES = {
  free: "border border-fm-ink text-fm-ink bg-transparent",
  premium: "bg-fm-ink text-white",
  members: "border border-fm-muted text-fm-muted bg-transparent",
  enterprise: "bg-fm-accent text-white",
};

const LABELS = {
  free: "Free",
  premium: "Premium",
  members: "Members Only",
  enterprise: "Enterprise",
};

export default function AccessBadge({ type, className = "" }) {
  const key = (type || "free").toLowerCase();
  return (
    <span
      data-testid={`access-badge-${key}`}
      className={`inline-flex items-center uppercase text-[11px] font-bold tracking-wide px-2.5 py-1 ${STYLES[key] || STYLES.free} ${className}`}
    >
      {LABELS[key] || "Free"}
    </span>
  );
}
