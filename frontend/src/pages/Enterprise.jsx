import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import api, { formatApiError } from "@/lib/api";
import SEO from "@/components/seo/SEO";
import { SectionHeading } from "@/pages/Home";
import { toast } from "sonner";

export default function Enterprise() {
  const [params] = useSearchParams();
  const [form, setForm] = useState({ name: "", email: "", company: "", phone: "", requirement: "" });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/enterprise-enquiry", { ...form, report_slug: params.get("report") || "", honeypot: "" });
      setSent(true);
      toast.success("Enquiry submitted.");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14" data-testid="enterprise-page">
      <SEO title="Enterprise & Custom Research" description="Custom research, sponsored research and enterprise licences from Fiscal Metrics." canonical="/enterprise" />
      <SectionHeading eyebrow="For Organisations" title="Enterprise & Custom Research" />
      <p className="text-fm-muted max-w-2xl mb-10">Custom research, sponsored research with editorial independence, enterprise licences, data licensing, benchmark studies and industry surveys.</p>
      {sent ? (
        <div className="bg-white border border-fm-borderLight p-8" data-testid="enterprise-submitted-message">Thank you. Our enterprise research team will contact you shortly.</div>
      ) : (
        <form onSubmit={submit} className="bg-white border border-fm-borderLight p-8 grid gap-4" data-testid="enterprise-enquiry-form">
          <Field label="Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} testId="enterprise-name-input" required />
          <Field label="Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} testId="enterprise-email-input" required />
          <Field label="Company" value={form.company} onChange={(v) => setForm({ ...form, company: v })} testId="enterprise-company-input" required />
          <Field label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} testId="enterprise-phone-input" />
          <div>
            <label className="text-xs uppercase tracking-widest text-fm-muted">Requirement</label>
            <textarea data-testid="enterprise-requirement-textarea" required rows={5} value={form.requirement} onChange={(e) => setForm({ ...form, requirement: e.target.value })} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
          </div>
          <button disabled={submitting} data-testid="enterprise-submit-button" className="bg-fm-accent text-white font-semibold py-3 hover:bg-fm-accentDark disabled:opacity-60">
            {submitting ? "Submitting..." : "Submit Enquiry"}
          </button>
        </form>
      )}
    </div>
  );
}

function Field({ label, value, onChange, testId, type = "text", required }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-fm-muted">{label}</label>
      <input data-testid={testId} type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
    </div>
  );
}
