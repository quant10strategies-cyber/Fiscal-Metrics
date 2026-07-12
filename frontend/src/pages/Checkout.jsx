import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api, { formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import SEO from "@/components/seo/SEO";
import { toast } from "sonner";

export default function Checkout() {
  const { slug } = useParams();
  const { user } = useAuth();
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const [billing, setBilling] = useState({ billing_name: user?.name || "", billing_email: user?.email || "", billing_phone: "", billing_address: "", billing_country: "India", billing_state: "", billing_postal_code: "", company: "", gstin: "" });
  const navigate = useNavigate();

  useEffect(() => {
    api.get(`/reports/${slug}`).then((r) => setReport(r.data));
  }, [slug]);

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    document.body.appendChild(script);
    return () => document.body.removeChild(script);
  }, []);

  const pay = async () => {
    setBusy(true);
    try {
      const { data: order } = await api.post("/orders", { report_slug: slug, ...billing });
      const options = {
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        order_id: order.order_id,
        name: "Fiscal Metrics",
        description: order.report_title,
        prefill: { name: billing.billing_name, email: billing.billing_email, contact: billing.billing_phone },
        theme: { color: "#C8102E" },
        handler: async (response) => {
          try {
            await api.post("/orders/verify", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            navigate(`/payment-success?report=${slug}`);
          } catch (err) {
            navigate("/payment-failure");
          }
        },
        modal: { ondismiss: () => navigate("/payment-pending") },
      };
      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", () => navigate("/payment-failure"));
      rzp.open();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail));
    } finally {
      setBusy(false);
    }
  };

  if (!report) return <div className="py-24 text-center text-fm-muted">Loading...</div>;

  return (
    <div className="max-w-xl mx-auto px-4 py-16" data-testid="checkout-page">
      <SEO title="Checkout" noindex canonical={`/checkout/${slug}`} />
      <h1 className="font-serif text-3xl mb-8">Checkout</h1>
      <div className="bg-fm-bg border border-fm-borderLight p-6 mb-6 flex justify-between items-center" data-testid="checkout-order-summary">
        <div>
          <p className="font-serif text-lg">{report.title}</p>
          <p className="text-sm text-fm-muted">Personal Licence</p>
        </div>
        <p className="font-serif text-xl">₹{(report.sale_price || report.regular_price)?.toLocaleString("en-IN")}</p>
      </div>
      <div className="bg-white border border-fm-borderLight p-6 grid gap-4">
        <BillingField label="Full Name" value={billing.billing_name} onChange={(v) => setBilling({ ...billing, billing_name: v })} testId="checkout-name-input" />
        <BillingField label="Email" value={billing.billing_email} onChange={(v) => setBilling({ ...billing, billing_email: v })} testId="checkout-email-input" />
        <BillingField label="Mobile" value={billing.billing_phone} onChange={(v) => setBilling({ ...billing, billing_phone: v })} testId="checkout-phone-input" />
        <BillingField label="Company (optional)" value={billing.company} onChange={(v) => setBilling({ ...billing, company: v })} testId="checkout-company-input" />
        <BillingField label="GSTIN (optional)" value={billing.gstin} onChange={(v) => setBilling({ ...billing, gstin: v })} testId="checkout-gstin-input" />
        <button onClick={pay} disabled={busy} data-testid="checkout-pay-button" className="bg-fm-accent text-white font-semibold py-3 hover:bg-fm-accentDark disabled:opacity-60">
          {busy ? "Processing..." : "Pay with Razorpay"}
        </button>
        <p className="text-xs text-fm-muted text-center">Payments processed securely via Razorpay. Test Mode is active.</p>
      </div>
    </div>
  );
}

function BillingField({ label, value, onChange, testId }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-fm-muted">{label}</label>
      <input data-testid={testId} value={value} onChange={(e) => onChange(e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
    </div>
  );
}
