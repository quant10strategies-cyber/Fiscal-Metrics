import { useEffect, useState } from "react";
import api from "@/lib/api";

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [entitlements, setEntitlements] = useState([]);
  useEffect(() => {
    api.get("/admin/orders").then((r) => setOrders(r.data));
    api.get("/admin/entitlements").then((r) => setEntitlements(r.data));
  }, []);

  return (
    <div data-testid="admin-orders-page">
      <h1 className="font-serif text-3xl mb-8">Orders & Payments</h1>
      <table className="w-full text-sm bg-white border border-fm-borderLight mb-12">
        <thead><tr className="text-left border-b border-fm-borderLight text-xs uppercase text-fm-muted"><th className="p-3">Report</th><th className="p-3">Customer</th><th className="p-3">Amount</th><th className="p-3">Status</th><th className="p-3">Date</th><th className="p-3">Invoice</th></tr></thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className="border-b border-fm-borderLight" data-testid={`order-row-${o.id}`}>
              <td className="p-3">{o.report_title}</td>
              <td className="p-3">{o.billing_email}</td>
              <td className="p-3">₹{(o.amount / 100).toLocaleString("en-IN")}</td>
              <td className="p-3 capitalize">{o.status}</td>
              <td className="p-3">{new Date(o.created_at).toLocaleDateString("en-IN")}</td>
              <td className="p-3">
                {o.invoice_id ? (
                  <a href={`${process.env.REACT_APP_BACKEND_URL}/api/admin/invoices/${o.invoice_id}/download`} data-testid={`admin-download-invoice-${o.id}`} className="text-fm-accent hover:underline">{o.invoice_number}</a>
                ) : <span className="text-fm-muted">—</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="font-serif text-xl mb-4">Download Entitlements</h2>
      <table className="w-full text-sm bg-white border border-fm-borderLight">
        <thead><tr className="text-left border-b border-fm-borderLight text-xs uppercase text-fm-muted"><th className="p-3">User</th><th className="p-3">Report</th><th className="p-3">Status</th><th className="p-3">Granted</th></tr></thead>
        <tbody>
          {entitlements.map((e) => (
            <tr key={e.id} className="border-b border-fm-borderLight" data-testid={`entitlement-row-${e.id}`}>
              <td className="p-3">{e.user_id}</td><td className="p-3">{e.report_id}</td><td className="p-3 capitalize">{e.status}</td><td className="p-3">{new Date(e.granted_at).toLocaleDateString("en-IN")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
