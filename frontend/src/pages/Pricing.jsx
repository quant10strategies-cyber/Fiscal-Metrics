import { Link } from "react-router-dom";
import SEO from "@/components/seo/SEO";
import { SectionHeading } from "@/pages/Home";

const TIERS = [
  { name: "Free", price: "₹0", desc: "Direct access to selected reports, articles and research summaries.", features: ["Selected free reports", "Full insight article library", "Newsletter access"] },
  { name: "Premium Reports", price: "Pay per report", desc: "One-time purchase of individual premium research reports.", features: ["Full report PDF", "Sample preview before purchase", "Permanent access via Download Library"] },
  { name: "Enterprise", price: "Custom", desc: "Organisation-wide licences, custom research and data licensing.", features: ["Enterprise licence", "Custom & sponsored research", "Dedicated account contact"] },
];

export default function Pricing() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14" data-testid="pricing-page">
      <SEO title="Pricing & Access Options" description="Access options for Fiscal Metrics research." canonical="/pricing" />
      <SectionHeading eyebrow="Access" title="Pricing & Access Options" />
      <div className="grid sm:grid-cols-3 gap-6">
        {TIERS.map((t) => (
          <div key={t.name} className="bg-white border border-fm-borderLight p-8 flex flex-col gap-4">
            <h3 className="font-serif text-xl">{t.name}</h3>
            <div className="font-serif text-2xl text-fm-accent">{t.price}</div>
            <p className="text-sm text-fm-muted">{t.desc}</p>
            <ul className="text-sm grid gap-2 mt-2">{t.features.map((f) => <li key={f}>• {f}</li>)}</ul>
            <Link to={t.name === "Enterprise" ? "/enterprise" : "/research"} className="mt-auto text-center border border-fm-ink font-semibold py-2.5 hover:bg-fm-ink hover:text-white transition-colors">
              {t.name === "Enterprise" ? "Contact Us" : "Browse Reports"}
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
