import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import SEO from "@/components/seo/SEO";

const CONFIG = {
  success: { icon: CheckCircle2, title: "Payment Successful", body: "Your purchase is confirmed. The report is now available in your Download Library.", cta: "Go to Download Library", to: "/account/library" },
  pending: { icon: Clock, title: "Payment Pending", body: "We are confirming your payment. This can take a few minutes; you will receive a confirmation email once completed.", cta: "View Order History", to: "/account/orders" },
  failure: { icon: XCircle, title: "Payment Failed", body: "Your payment could not be completed. No amount has been charged for this attempt. Please try again.", cta: "Try Again", to: "/research" },
};

export default function PaymentResult({ status }) {
  const [params] = useSearchParams();
  const cfg = CONFIG[status];
  const Icon = cfg.icon;
  return (
    <div className="max-w-md mx-auto px-4 py-24 text-center" data-testid={`payment-${status}-page`}>
      <SEO title={cfg.title} noindex nofollow canonical={`/payment-${status}`} />
      <Icon size={48} className={status === "success" ? "text-fm-accent mx-auto" : status === "failure" ? "text-fm-accent mx-auto" : "text-fm-muted mx-auto"} />
      <h1 className="font-serif text-2xl mt-6">{cfg.title}</h1>
      <p className="text-fm-muted mt-3">{cfg.body}</p>
      <Link to={cfg.to} data-testid="payment-result-cta" className="inline-block mt-8 bg-fm-ink text-white font-semibold px-6 py-3 hover:bg-fm-accent">{cfg.cta}</Link>
    </div>
  );
}
