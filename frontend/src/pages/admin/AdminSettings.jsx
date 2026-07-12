import { useEffect, useState } from "react";
import api from "@/lib/api";
import { toast } from "sonner";
import MediaUploadField from "@/components/admin/MediaUploadField";

export default function AdminSettings() {
  const [settings, setSettings] = useState({});
  const load = () => api.get("/admin/settings").then((r) => setSettings(r.data));
  useEffect(() => { load(); }, []);

  const set = (k, v) => setSettings((s) => ({ ...s, [k]: v }));
  const setSocialLink = (platform, v) => setSettings((s) => ({ ...s, social_links: { ...(s.social_links || {}), [platform]: v } }));

  const save = async () => {
    await api.put("/admin/settings", settings);
    toast.success("Settings saved.");
    load();
  };

  return (
    <div data-testid="admin-settings-page" className="max-w-3xl">
      <h1 className="font-serif text-3xl mb-8">Site Settings & SEO</h1>

      <Section title="Branding">
        <TextField label="Site Name" value={settings.site_name} onChange={(v) => set("site_name", v)} testId="settings-site-name" />
        <TextField label="Tagline" value={settings.tagline} onChange={(v) => set("tagline", v)} testId="settings-tagline" />
        <TextField label="Legal Entity Name" value={settings.legal_entity_name} onChange={(v) => set("legal_entity_name", v)} testId="settings-legal-entity" />
        <MediaUploadField label="Header Logo" value={settings.logo_header} onChange={(v) => set("logo_header", v)} testId="settings-logo-header" />
        <MediaUploadField label="Mobile Logo" value={settings.logo_mobile} onChange={(v) => set("logo_mobile", v)} testId="settings-logo-mobile" />
        <MediaUploadField label="Footer Logo" value={settings.logo_footer} onChange={(v) => set("logo_footer", v)} testId="settings-logo-footer" />
        <MediaUploadField label="Dark Background Logo" value={settings.logo_dark} onChange={(v) => set("logo_dark", v)} testId="settings-logo-dark" />
        <MediaUploadField label="Favicon" value={settings.favicon} onChange={(v) => set("favicon", v)} testId="settings-favicon" />
        <MediaUploadField label="Social Sharing Image" value={settings.social_share_image} onChange={(v) => set("social_share_image", v)} testId="settings-social-image" />
      </Section>

      <Section title="Contact">
        <TextField label="Contact Email" value={settings.contact_email} onChange={(v) => set("contact_email", v)} testId="settings-contact-email" />
        <TextField label="Contact Phone" value={settings.contact_phone} onChange={(v) => set("contact_phone", v)} testId="settings-contact-phone" />
        <TextField label="Contact Address" value={settings.contact_address} onChange={(v) => set("contact_address", v)} testId="settings-contact-address" />
      </Section>

      <Section title="Social Media">
        <TextField label="X (Twitter) Profile URL" value={settings.social_links?.x} onChange={(v) => setSocialLink("x", v)} testId="settings-social-x-url" />
        <TextField label="LinkedIn Company Page URL" value={settings.social_links?.linkedin} onChange={(v) => setSocialLink("linkedin", v)} testId="settings-social-linkedin-url" />
        <p className="text-xs text-fm-muted col-span-2">These links power the "Follow us" icons in the site footer — leave blank to hide an icon.</p>
      </Section>

      <Section title="Research in Numbers (Demonstration Values)">
        <TextField label="Reports Published" type="number" value={settings.reports_published} onChange={(v) => set("reports_published", parseInt(v) || 0)} testId="settings-reports-published" />
        <TextField label="Surveys Completed" type="number" value={settings.surveys_completed} onChange={(v) => set("surveys_completed", parseInt(v) || 0)} testId="settings-surveys-completed" />
        <TextField label="Professionals Surveyed" type="number" value={settings.professionals_surveyed} onChange={(v) => set("professionals_surveyed", parseInt(v) || 0)} testId="settings-professionals-surveyed" />
        <TextField label="Sectors Covered" type="number" value={settings.sectors_covered} onChange={(v) => set("sectors_covered", parseInt(v) || 0)} testId="settings-sectors-covered" />
        <TextField label="Countries Compared" type="number" value={settings.countries_compared} onChange={(v) => set("countries_compared", parseInt(v) || 0)} testId="settings-countries-compared" />
        <TextField label="Data Points Analysed" type="number" value={settings.data_points_analysed} onChange={(v) => set("data_points_analysed", parseInt(v) || 0)} testId="settings-data-points" />
      </Section>

      <Section title="Homepage">
        <TextField label="Featured Report Slug" value={settings.featured_report_slug} onChange={(v) => set("featured_report_slug", v)} testId="settings-featured-report-slug" />
      </Section>

      <Section title="Analytics & Search Engine Integrations">
        <TextField label="Google Analytics 4 Measurement ID" value={settings.ga4_id} onChange={(v) => set("ga4_id", v)} testId="settings-ga4-id" />
        <TextField label="Google Tag Manager Container ID" value={settings.gtm_id} onChange={(v) => set("gtm_id", v)} testId="settings-gtm-id" />
        <TextField label="Google Search Console Verification" value={settings.gsc_verification} onChange={(v) => set("gsc_verification", v)} testId="settings-gsc-verification" />
        <TextField label="Bing Webmaster Verification" value={settings.bing_verification} onChange={(v) => set("bing_verification", v)} testId="settings-bing-verification" />
        <TextField label="Microsoft Clarity ID" value={settings.clarity_id} onChange={(v) => set("clarity_id", v)} testId="settings-clarity-id" />
        <TextField label="Meta Pixel ID (disabled by default)" value={settings.meta_pixel_id} onChange={(v) => set("meta_pixel_id", v)} testId="settings-meta-pixel-id" />
        <TextField label="LinkedIn Insight Tag ID (disabled by default)" value={settings.linkedin_insight_id} onChange={(v) => set("linkedin_insight_id", v)} testId="settings-linkedin-id" />
        <p className="text-xs text-fm-muted">Sitemap: <code>{process.env.REACT_APP_BACKEND_URL}/sitemap.xml</code> · Robots: <code>{process.env.REACT_APP_BACKEND_URL}/robots.txt</code></p>
      </Section>

      <Section title="Razorpay">
        <p className="text-sm">Active Mode: <span className="font-bold uppercase text-fm-accent" data-testid="razorpay-mode-label">{settings.razorpay_mode || "test"}</span></p>
        <p className="text-xs text-fm-muted">Razorpay keys are configured via secure server-side environment variables and cannot be edited from this panel.</p>
      </Section>

      <Section title="GST Invoicing">
        <TextField label="Seller GSTIN" value={settings.seller_gstin} onChange={(v) => set("seller_gstin", v)} testId="settings-seller-gstin" />
        <TextField label="Seller State (for CGST/SGST vs IGST)" value={settings.seller_state} onChange={(v) => set("seller_state", v)} testId="settings-seller-state" />
        <TextField label="Seller Registered Address" value={settings.seller_address} onChange={(v) => set("seller_address", v)} testId="settings-seller-address" />
        <TextField label="GST Rate (%)" type="number" value={settings.gst_rate} onChange={(v) => set("gst_rate", parseFloat(v) || 18)} testId="settings-gst-rate" />
        <p className="text-xs text-fm-muted col-span-2">A GST tax invoice is generated automatically and emailed to the customer whenever a premium report purchase is captured. Set your real GSTIN here before going live — invoices generated before this is filled will show "Not configured".</p>
      </Section>

      <button onClick={save} data-testid="save-settings-button" className="bg-fm-accent text-white font-semibold px-8 py-3 hover:bg-fm-accentDark">Save Settings</button>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="bg-white border border-fm-borderLight p-6 mb-6">
      <h2 className="font-serif text-xl mb-4 border-b border-fm-borderLight pb-3">{title}</h2>
      <div className="grid sm:grid-cols-2 gap-4">{children}</div>
    </div>
  );
}
function TextField({ label, value, onChange, testId, type = "text" }) {
  return (<div><label className="text-xs uppercase tracking-widest text-fm-muted">{label}</label><input data-testid={testId} type={type} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" /></div>);
}
