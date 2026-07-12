import { useEffect, useState } from "react";
import api from "@/lib/api";

export default function AdminForms() {
  const [subscribers, setSubscribers] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [enterprise, setEnterprise] = useState([]);

  useEffect(() => {
    api.get("/admin/newsletter-subscribers").then((r) => setSubscribers(r.data));
    api.get("/admin/contact-enquiries").then((r) => setContacts(r.data));
    api.get("/admin/enterprise-enquiries").then((r) => setEnterprise(r.data));
  }, []);

  return (
    <div data-testid="admin-forms-page">
      <h1 className="font-serif text-3xl mb-8">Subscribers & Enquiries</h1>

      <h2 className="font-serif text-xl mb-4">Newsletter Subscribers ({subscribers.length})</h2>
      <ListTable rows={subscribers} cols={["name", "email", "subscribed_at"]} testPrefix="subscriber" />

      <h2 className="font-serif text-xl mb-4 mt-10">Contact Enquiries ({contacts.length})</h2>
      <ListTable rows={contacts} cols={["name", "email", "subject", "created_at"]} testPrefix="contact" />

      <h2 className="font-serif text-xl mb-4 mt-10">Enterprise Enquiries ({enterprise.length})</h2>
      <ListTable rows={enterprise} cols={["name", "company", "email", "created_at"]} testPrefix="enterprise" />
    </div>
  );
}

function ListTable({ rows, cols, testPrefix }) {
  if (rows.length === 0) return <p className="text-sm text-fm-muted mb-6">None yet.</p>;
  return (
    <table className="w-full text-sm bg-white border border-fm-borderLight mb-6">
      <thead><tr className="text-left border-b border-fm-borderLight text-xs uppercase text-fm-muted">{cols.map((c) => <th key={c} className="p-3 capitalize">{c.replace("_", " ")}</th>)}</tr></thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={r.id || i} className="border-b border-fm-borderLight" data-testid={`${testPrefix}-row-${i}`}>
            {cols.map((c) => <td key={c} className="p-3">{c.includes("_at") ? new Date(r[c]).toLocaleDateString("en-IN") : r[c]}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
