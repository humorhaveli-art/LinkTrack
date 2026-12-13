import { useEffect, useState } from "react";
import { Link2, Plus, Copy, Trash2, RefreshCw, LockKeyhole } from "lucide-react";

type LinkItem = { slug: string; destinationUrl: string; title?: string; createdAt: string };
const request = async (path: string, key: string, options: RequestInit = {}) => {
  const response = await fetch(path, { ...options, headers: { "Content-Type": "application/json", "x-admin-key": key, ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
};
export default function App() {
  const [key, setKey] = useState(localStorage.getItem("lt_admin_key") || "");
  const [draftKey, setDraftKey] = useState(key);
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [clicks, setClicks] = useState<Record<string, number>>({});
  async function refresh() {
    try {
      const data = await request("/api/links", key);
      setLinks(data.links || []);
      const totals: Record<string, number> = {};
      await Promise.all((data.links || []).map(async (link: LinkItem) => {
        try { const a = await request("/api/analytics?slug=" + encodeURIComponent(link.slug), key); totals[link.slug] = a.totalClicks || 0; } catch {}
      }));
      setClicks(totals);
    } catch (e: any) { setError(e.message); }
  }
  useEffect(() => { if (key) refresh(); }, [key]);
  function connect() {
    if (!draftKey.trim()) return;
    localStorage.setItem("lt_admin_key", draftKey.trim());
    setKey(draftKey.trim());
  }
  async function create(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      await request("/api/links", key, { method: "POST", body: JSON.stringify({ destinationUrl: url, title, slug: slug || undefined }) });
      setUrl(""); setTitle(""); setSlug(""); await refresh();
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  }
  async function remove(s: string) {
    if (!confirm("Delete this short link?")) return;
    try { await request("/api/links?slug=" + encodeURIComponent(s), key, { method: "DELETE" }); await refresh(); }
    catch (e: any) { setError(e.message); }
  }
  async function copy(s: string) {
    try { await navigator.clipboard.writeText(window.location.origin + "/s/" + s); }
    catch { setError("Clipboard unavailable. Copy the link manually."); }
  }
  if (!key) return <main className="login-wrap"><div className="login-card"><div className="brand-mark"><Link2 /></div><div className="eyebrow">LINK ANALYTICS PLATFORM</div><h1>Welcome to <span>LinkTrack</span></h1><p className="muted">Connect your dashboard with your admin API key.</p><label>Admin API key</label><input type="password" value={draftKey} onChange={e => setDraftKey(e.target.value)} placeholder="Paste ADMIN_API_KEY" /><button className="primary full" onClick={connect}><LockKeyhole size={16} /> Connect dashboard</button><p className="hint">Your key is saved in this browser's local storage. Use only on a trusted device.</p></div></main>;
  return <div className="app-shell"><aside className="sidebar"><div className="brand"><div className="brand-mark"><Link2 /></div><span>linktrack</span><span className="beta">BETA</span></div><div className="side-label">WORKSPACE</div><div className="secure-note"><LockKeyhole size={15} /><span>Private workspace<br /><small>Protected by your API key</small></span></div><button className="nav logout" onClick={() => { localStorage.removeItem("lt_admin_key"); setKey(""); }}>Disconnect</button></aside><main className="main"><header className="topbar"><div><div className="eyebrow">LINK MANAGEMENT</div><h1>My links</h1></div><button className="icon-btn" onClick={refresh} title="Refresh"><RefreshCw size={17} /></button></header>{error && <div className="alert error">{error}</div>}<section className="stats-grid"><div className="stat-card"><div className="stat-top">Total links</div><strong>{links.length}</strong><small>Links in your workspace</small></div><div className="stat-card"><div className="stat-top">Tracked clicks</div><strong>{Object.values(clicks).reduce((a, b) => a + b, 0)}</strong><small>Across all links</small></div></section><section className="panel"><div className="panel-head"><div><h2>Create a short link</h2><p>Redirect visitors directly to the original destination.</p></div></div><form onSubmit={create}><label>Destination URL *</label><input required type="url" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://www.instagram.com/yourprofile/" /><label>Link title</label><input value={title} onChange={e => setTitle(e.target.value)} placeholder="Instagram campaign" /><label>Custom alias (optional)</label><input value={slug} onChange={e => setSlug(e.target.value)} placeholder="my-instagram-link" /><button className="primary full" disabled={busy}>{busy ? "Creating..." : <><Plus size={16} /> Create short link</>}</button></form></section><section className="panel"><div className="panel-head"><div><h2>Your shortened links</h2><p>Copy, track, or delete a destination.</p></div><span className="count-pill">{links.length} links</span></div><div className="table-wrap"><table><thead><tr><th>LINK</th><th>DESTINATION</th><th>CLICKS</th><th>ACTIONS</th></tr></thead><tbody>{links.map(link => <tr key={link.slug}><td><div className="short-cell"><b>{link.title || link.slug}</b><a href={"/s/" + link.slug} target="_blank" rel="noreferrer">{window.location.origin + "/s/" + link.slug}</a></div></td><td><span className="destination">{link.destinationUrl}</span></td><td>{clicks[link.slug] || 0}</td><td><div className="row-actions"><button title="Copy" onClick={() => copy(link.slug)}><Copy size={15} /></button><button title="Delete" onClick={() => remove(link.slug)}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table>{!links.length && <div className="empty">No links yet. Create your first short link.</div>}</div></section><footer>LinkTrack · Privacy-conscious link analytics · Approximate location only</footer></main></div>;
}