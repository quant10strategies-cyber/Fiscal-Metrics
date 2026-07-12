import { useState } from "react";
import { Link } from "react-router-dom";
import { useEffect } from "react";
import { Linkedin, X as XIcon } from "lucide-react";
import { FOOTER_LINKS } from "@/constants/nav";
import api, { formatApiError } from "@/lib/api";
import { toast } from "sonner";

export default function Footer() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [logo, setLogo] = useState(null);
  const [socialLinks, setSocialLinks] = useState({});

  useEffect(() => {
    api.get("/settings/public").then((r) => {
      setLogo(r.data.logo_footer);
      setSocialLinks(r.data.social_links || {});
    }).catch(() => {});
  }, []);

  const subscribe = async (e) => {
    e.preventDefault();
    if (!consent) {
      toast.error("Please accept the Privacy Policy to subscribe.");
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/newsletter/subscribe", { name, email, consent, honeypot: "" });
      toast.success("Subscribed successfully.");
      setEmail(""); setName(""); setConsent(false);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-fm-ink text-white" data-testid="site-footer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-6 gap-10">
        <div className="md:col-span-2">
          {logo ? (
            <img src={`${process.env.REACT_APP_BACKEND_URL}/api/media/file/${logo}`} alt="Fiscal Metrics" className="h-10 w-auto brightness-0 invert" />
          ) : (
            <span className="font-serif font-bold text-xl">FISCAL <span className="text-fm-accent">METRICS</span></span>
          )}
          <p className="text-sm text-white/60 mt-4 leading-relaxed max-w-xs">
            Independent Fiscal and Institutional Intelligence. Research. Insight. Impact.
          </p>
          {(socialLinks.x || socialLinks.linkedin) && (
            <div className="flex items-center gap-3 mt-5" data-testid="footer-social-links">
              {socialLinks.x && (
                <a href={socialLinks.x} target="_blank" rel="noopener noreferrer" aria-label="Follow us on X" title="Follow us on X" data-testid="footer-social-x-link" className="w-9 h-9 flex items-center justify-center border border-white/25 hover:border-fm-accent hover:text-fm-accent transition-colors">
                  <XIcon size={15} />
                </a>
              )}
              {socialLinks.linkedin && (
                <a href={socialLinks.linkedin} target="_blank" rel="noopener noreferrer" aria-label="Follow us on LinkedIn" title="Follow us on LinkedIn" data-testid="footer-social-linkedin-link" className="w-9 h-9 flex items-center justify-center border border-white/25 hover:border-fm-accent hover:text-fm-accent transition-colors">
                  <Linkedin size={15} />
                </a>
              )}
            </div>
          )}
          <form onSubmit={subscribe} className="mt-6" data-testid="footer-newsletter-form">
            <label className="text-xs uppercase tracking-widest text-white/50">Newsletter</label>
            <div className="flex flex-col gap-2 mt-2">
              <input required data-testid="newsletter-name-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="bg-transparent border border-white/25 px-3 py-2 text-sm placeholder:text-white/40" />
              <input required type="email" data-testid="newsletter-email-input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="bg-transparent border border-white/25 px-3 py-2 text-sm placeholder:text-white/40" />
              <label className="flex items-start gap-2 text-xs text-white/60">
                <input type="checkbox" data-testid="newsletter-consent-checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
                I agree to the <Link to="/legal/privacy-policy" className="underline">Privacy Policy</Link>
              </label>
              <button type="submit" disabled={submitting} data-testid="newsletter-submit-button" className="bg-fm-accent text-white text-sm font-semibold py-2 mt-1 hover:bg-fm-accentDark transition-colors disabled:opacity-60">
                {submitting ? "Subscribing..." : "Subscribe"}
              </button>
            </div>
          </form>
        </div>

        <FooterCol title="Research" links={FOOTER_LINKS.research} />
        <FooterCol title="Methodology" links={FOOTER_LINKS.methodology} />
        <FooterCol title="Company" links={FOOTER_LINKS.company} />
        <FooterCol title="Legal" links={FOOTER_LINKS.legal} />
      </div>
      <div className="border-t border-white/10 py-6 text-center text-xs text-white/50 px-4">
        © {new Date().getFullYear()} Quant10 Fiscal Strategies Private Limited. All rights reserved. Fiscal Metrics is an independent research publication.
      </div>
    </footer>
  );
}

function FooterCol({ title, links }) {
  return (
    <div>
      <h4 className="text-xs uppercase tracking-widest text-white/50 mb-4">{title}</h4>
      <ul className="flex flex-col gap-2.5">
        {links.map((l) => (
          <li key={l.path}>
            <Link to={l.path} className="text-sm text-white/75 hover:text-white transition-colors">{l.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
