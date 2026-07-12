import { Link } from "react-router-dom";
import SEO from "@/components/seo/SEO";

export default function Cart() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-32 text-center" data-testid="cart-page">
      <SEO title="Checkout" noindex nofollow canonical="/cart" />
      <h1 className="font-serif text-2xl">Instant Checkout</h1>
      <p className="text-fm-muted mt-3">Fiscal Metrics reports are purchased individually and instantly — there is no multi-item cart. Select a premium report to proceed directly to checkout.</p>
      <Link to="/research" className="inline-block mt-8 bg-fm-ink text-white font-semibold px-6 py-3 hover:bg-fm-accent">Browse Reports</Link>
    </div>
  );
}
