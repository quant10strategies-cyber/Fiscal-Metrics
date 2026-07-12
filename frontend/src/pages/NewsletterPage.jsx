import { useState } from "react";
import api, { formatApiError } from "@/lib/api";
import SEO from "@/components/seo/SEO";
import { SectionHeading } from "@/pages/Home";
import { toast } from "sonner";

export default function NewsletterPage() {
  const [form, setForm] = useState({ name: "", email: "", consent: false });
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/newsletter/subscribe", { ...form, honeypot: "" });
      toast.success("Subscribed successfully.");
      setForm({ name: "", email: "", consent: false });
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14" data-testid="newsletter-page">
      <SEO title="Newsletter" description="Subscribe to the Fiscal Metrics newsletter." canonical="/newsletter" />
      <SectionHeading eyebrow="Stay Informed" title="Newsletter" />
      <form onSubmit={submit} className="bg-white border border-fm-borderLight p-8 grid gap-4" data-testid="newsletter-page-form">
        <div>
          <label className="text-xs uppercase tracking-widest text-fm-muted">Name</label>
          <input data-testid="newsletter-page-name-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
        </div>
        <div>
          <label className="text-xs uppercase tracking-widest text-fm-muted">Email</label>
          <input data-testid="newsletter-page-email-input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
        </div>
        <label className="flex items-start gap-2 text-sm">
          <input data-testid="newsletter-page-consent-checkbox" type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} className="mt-1" />
          I agree to receive emails and accept the Privacy Policy.
        </label>
        <button disabled={submitting} data-testid="newsletter-page-submit-button" className="bg-fm-accent text-white font-semibold py-3 hover:bg-fm-accentDark disabled:opacity-60">
          {submitting ? "Subscribing..." : "Subscribe"}
        </button>
      </form>
    </div>
  );
}
