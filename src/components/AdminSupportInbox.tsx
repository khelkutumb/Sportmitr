import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type SupportRequest = {
  id: string;
  category: "contact" | "report" | "feedback";
  sender_name: string;
  reply_email: string;
  subject: string;
  message: string;
  page_path: string;
  status: "new" | "in_progress" | "resolved" | "closed";
  admin_response: string;
  created_at: string;
};

const statuses: SupportRequest["status"][] = ["new", "in_progress", "resolved", "closed"];

export default function AdminSupportInbox() {
  const [items, setItems] = useState<SupportRequest[]>([]);
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Record<string, SupportRequest["status"]>>({});
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase.from("support_requests")
      .select("id,category,sender_name,reply_email,subject,message,page_path,status,admin_response,created_at")
      .order("created_at", { ascending: false }).limit(100);
    setLoading(false);
    if (error) {
      setNotice("Could not load support requests. Check the support inbox migration and admin role.");
      return;
    }
    const rows = (data ?? []) as SupportRequest[];
    setItems(rows);
    setResponses(Object.fromEntries(rows.map(row => [row.id, row.admin_response ?? ""])));
    setStatus(Object.fromEntries(rows.map(row => [row.id, row.status])));
    setNotice("");
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function save(item: SupportRequest) {
    if (!supabase) return;
    setSaving(item.id);
    setNotice("");
    const { error } = await supabase.from("support_requests").update({
      status: status[item.id] ?? item.status,
      admin_response: (responses[item.id] ?? "").trim(),
      updated_at: new Date().toISOString(),
    }).eq("id", item.id);
    setSaving(null);
    if (error) {
      setNotice("Could not save this support request. Check admin permissions.");
      return;
    }
    setNotice("Support request updated.");
    await load();
  }

  return <section className="content-card admin-section">
    <div className="admin-section-title">
      <div><span className="eyebrow">CUSTOMER SUPPORT</span><h2>Support inbox</h2></div>
      <span>{items.length} recent</span>
    </div>
    {notice && <p className="admin-notice" role="status">{notice}</p>}
    {loading ? <p className="search-hint">Loading support requests…</p>
      : items.length === 0 ? <p className="search-hint">No support requests have been submitted.</p>
      : <div className="admin-article-list">
        {items.map(item => <article className="admin-article-row" key={item.id}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <strong>{item.subject}</strong>
            <small>{item.category} · {item.sender_name} · {item.reply_email} · {new Date(item.created_at).toLocaleString()}</small>
            <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{item.message}</p>
            {item.page_path && <small>Page: {item.page_path}</small>}
            <label>Status
              <select value={status[item.id] ?? item.status} onChange={event => setStatus(current => ({ ...current, [item.id]: event.target.value as SupportRequest["status"] }))}>
                {statuses.map(value => <option value={value} key={value}>{value.replace("_", " ")}</option>)}
              </select>
            </label>
            <label>Internal response / resolution note
              <textarea rows={3} maxLength={5000} value={responses[item.id] ?? ""} onChange={event => setResponses(current => ({ ...current, [item.id]: event.target.value }))}/>
            </label>
            <button className="admin-primary-button" onClick={() => void save(item)} disabled={saving === item.id}>{saving === item.id ? "Saving…" : "Save update"}</button>
          </div>
        </article>)}
      </div>}
  </section>;
}
