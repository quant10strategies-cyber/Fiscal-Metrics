import { useState } from "react";
import api, { formatApiError } from "@/lib/api";
import SEO from "@/components/seo/SEO";
import { SectionHeading } from "@/pages/Home";
import { toast } from "sonner";

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/contact", { ...form, honeypot: "" });
      setSent(true);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14" data-testid="contact-page">
      <SEO title="Contact" description="Contact Fiscal Metrics Research." canonical="/contact" />
      <SectionHeading eyebrow="Get in Touch" title="Contact" />
      {sent ? (
        <div className="bg-white border border-fm-borderLight p-8" data-testid="contact-submitted-message">Thank you. Your message has been received.</div>
      ) : (
        <form onSubmit={submit} className="bg-white border border-fm-borderLight p-8 grid gap-4" data-testid="contact-form">
          <div>
            <label className="text-xs uppercase tracking-widest text-fm-muted">Name</label>
            <input data-testid="contact-name-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-fm-muted">Email</label>
            <input data-testid="contact-email-input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-fm-muted">Subject</label>
            <input data-testid="contact-subject-input" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-fm-muted">Message</label>
            <textarea data-testid="contact-message-textarea" required rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
          </div>
          <button disabled={submitting} data-testid="contact-submit-button" className="bg-fm-accent text-white font-semibold py-3 hover:bg-fm-accentDark disabled:opacity-60">
            {submitting ? "Sending..." : "Send Message"}
          </button>
        </form>
      )}
    </div>
  );
}
