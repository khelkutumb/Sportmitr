import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { Activity, BookOpen, CheckCircle2, ClipboardList, Database, LogOut, ShieldCheck, Trophy, Users, Sparkles } from "lucide-react";
import EmptyState from "../components/EmptyState";
import AdminDataManager from "../components/AdminDataManager";
import AdminReviewQueue from "../components/AdminReviewQueue";
import AdminRelationshipManager from "../components/AdminRelationshipManager";
import AdminSupportInbox from "../components/AdminSupportInbox";
import { supabase } from "../lib/supabase";

type Role = "admin" | "sports_data_admin" | "editor";
type SportCategory = "team" | "individual" | "mixed";
type SportOption = { id: string; slug: string; name: Record<string, string>; category: SportCategory };
type ArticleRow = { id: string; title: string; slug: string; status: string; created_at: string };

type DashboardCounts = {
  athletes: number;
  teams: number;
  competitions: number;
  matches: number;
  records: number;
  articles: number;
};

const emptyCounts: DashboardCounts = {
  athletes: 0, teams: 0, competitions: 0, matches: 0, records: 0, articles: 0,
};

function makeSlug(value: string): string {
  return value.toLowerCase().trim().normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function AdminPage() {
  const client = supabase;
  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(Boolean(client));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [counts, setCounts] = useState<DashboardCounts>(emptyCounts);
  const [sports, setSports] = useState<SportOption[]>([]);
  const [articles, setArticles] = useState<ArticleRow[]>([]);
  const [sportSlug, setSportSlug] = useState("");
  const [sportNameEn, setSportNameEn] = useState("");
  const [sportNameHi, setSportNameHi] = useState("");
  const [sportCategory, setSportCategory] = useState<SportCategory>("team");
  const [articleTitle, setArticleTitle] = useState("");
  const [articleSlug, setArticleSlug] = useState("");
  const [articleExcerpt, setArticleExcerpt] = useState("");
  const [articleBody, setArticleBody] = useState("");
  const [articleCategory, setArticleCategory] = useState("analysis");
  const [authorName, setAuthorName] = useState("");

  const role = session?.user.app_metadata?.role as Role | undefined;
  const canManageSports = role === "admin" || role === "sports_data_admin";
  const canManageEditorial = role === "admin" || role === "editor";
  const roleLabel = role === "sports_data_admin" ? "Sports data administrator" : role === "editor" ? "Editor" : "Administrator";

  useEffect(() => {
    if (!client) {
      setCheckingSession(false);
      return;
    }
    let active = true;
    void client.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session);
        setCheckingSession(false);
      }
    });
    const { data: listener } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setCheckingSession(false);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [client]);

  useEffect(() => {
    if (!client || !session || (!canManageSports && !canManageEditorial)) return;
    let active = true;

    const load = async () => {
      const requests = await Promise.all([
        client.from("athletes").select("id", { count: "exact", head: true }),
        client.from("teams").select("id", { count: "exact", head: true }),
        client.from("competitions").select("id", { count: "exact", head: true }),
        client.from("matches").select("id", { count: "exact", head: true }),
        client.from("records").select("id", { count: "exact", head: true }),
        client.from("articles").select("id", { count: "exact", head: true }),
        client.from("sports").select("id,slug,name,category").order("display_order"),
        client.from("articles").select("id,title,slug,status,created_at").order("created_at", { ascending: false }).limit(30),
      ]);
      if (!active) return;
      setCounts({
        athletes: requests[0].count ?? 0,
        teams: requests[1].count ?? 0,
        competitions: requests[2].count ?? 0,
        matches: requests[3].count ?? 0,
        records: requests[4].count ?? 0,
        articles: requests[5].count ?? 0,
      });
      if (!requests[6].error) setSports((requests[6].data ?? []) as unknown as SportOption[]);
      if (!requests[7].error) setArticles((requests[7].data ?? []) as ArticleRow[]);
    };

    void load().catch(() => setNotice("Could not load the latest admin overview."));
    return () => { active = false; };
  }, [client, session, canManageSports, canManageEditorial]);

  const totalRecords = useMemo(() => Object.values(counts).reduce((sum, value) => sum + value, 0), [counts]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    setBusy(true);
    setNotice("");
    const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setNotice(error.message);
    else {
      setPassword("");
      setNotice("Signed in. Checking your Sportmitr admin role…");
    }
  }

  async function signOut() {
    if (!client) return;
    setBusy(true);
    const { error } = await client.auth.signOut();
    setBusy(false);
    setNotice(error ? error.message : "You have signed out.");
  }

  async function addSport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || !canManageSports) return;
    setBusy(true);
    setNotice("");
    const slug = makeSlug(sportSlug || sportNameEn);
    const { error } = await client.from("sports").insert({
      slug,
      name: { en: sportNameEn.trim(), hi: sportNameHi.trim() },
      description: { en: "" },
      category: sportCategory,
      is_active: true,
    });
    setBusy(false);
    if (error) setNotice(error.message);
    else {
      setSportSlug("");
      setSportNameEn("");
      setSportNameHi("");
      setNotice("Sport added to the registry.");
      const { data } = await client.from("sports").select("id,slug,name,category").order("display_order");
      if (data) setSports(data as unknown as SportOption[]);
    }
  }

  async function addArticle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || !canManageEditorial || !session) return;
    setBusy(true);
    setNotice("");
    const { error } = await client.from("articles").insert({
      title: articleTitle.trim(),
      slug: makeSlug(articleSlug || articleTitle),
      excerpt: articleExcerpt.trim() || null,
      body_markdown: articleBody,
      category: articleCategory,
      author_display_name: authorName.trim(),
      status: "draft",
      created_by: session.user.id,
      updated_by: session.user.id,
    });
    setBusy(false);
    if (error) setNotice(error.message);
    else {
      setArticleTitle("");
      setArticleSlug("");
      setArticleExcerpt("");
      setArticleBody("");
      setNotice("Article draft saved. It is not public until reviewed and published.");
      const { data } = await client.from("articles").select("id,title,slug,status,created_at").order("created_at", { ascending: false }).limit(30);
      if (data) setArticles(data as ArticleRow[]);
    }
  }

  async function changeArticleStatus(article: ArticleRow, status: "review" | "published") {
    if (!client || !canManageEditorial) return;
    setBusy(true);
    const update = status === "published"
      ? { status, published_at: new Date().toISOString() }
      : { status };
    const { error } = await client.from("articles").update(update).eq("id", article.id);
    setBusy(false);
    if (error) setNotice(error.message);
    else {
      setNotice(status === "published" ? "Article published." : "Article sent for editorial review.");
      const { data } = await client.from("articles").select("id,title,slug,status,created_at").order("created_at", { ascending: false }).limit(30);
      if (data) setArticles(data as ArticleRow[]);
    }
  }

  if (!client) {
    return <div className="standard-page"><EmptyState title="Backend not configured" body="Configure the Supabase URL and publishable key in the deployment environment before using the admin console."/></div>;
  }

  if (checkingSession) {
    return <div className="standard-page"><div className="content-card"><p className="search-hint">Checking admin session…</p></div></div>;
  }

  if (!session) {
    return (
      <div className="admin-login-wrap">
        <div className="admin-login-card content-card">
          <div className="admin-login-icon"><ShieldCheck size={25}/></div>
          <span className="eyebrow">SPORTMITR ADMINISTRATION</span>
          <h1>Admin sign in</h1>
          <p>Sign in with an invited Sportmitr editor or administrator account. Public registration is disabled here.</p>
          <form onSubmit={signIn} className="admin-form">
            <label>Email address<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required/></label>
            <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required/></label>
            <button className="admin-primary-button" disabled={busy}>{busy ? "Signing in…" : "Sign in securely"}</button>
          </form>
          {notice && <p className="admin-notice" role="status">{notice}</p>}
          <small className="admin-security-note"><ShieldCheck size={13}/> Access is verified by Supabase Auth and trusted app_metadata roles.</small>
        </div>
      </div>
    );
  }

  if (!canManageSports && !canManageEditorial) {
    return (
      <div className="standard-page">
        <div className="content-card admin-denied">
          <ShieldCheck size={28}/>
          <h1>Admin access not enabled</h1>
          <p>Your account is signed in, but it does not carry a Sportmitr admin or editor role in trusted app metadata.</p>
          <button className="admin-secondary-button" onClick={() => void signOut()} disabled={busy}><LogOut size={15}/> Sign out</button>
        </div>
      </div>
    );
  }

  return (
    <div className="standard-page admin-page">
      <div className="admin-page-heading">
        <div><span className="eyebrow">SPORTMITR CONTROL ROOM</span><h1>Admin dashboard</h1><p>Signed in as {session.user.email} · {roleLabel}</p></div>
        <button className="admin-secondary-button" onClick={() => void signOut()} disabled={busy}><LogOut size={15}/> Sign out</button>
      </div>

      {notice && <p className="admin-notice" role="status">{notice}</p>}

      <div className="admin-metrics">
        <div className="admin-metric"><Users size={18}/><strong>{counts.athletes}</strong><span>Athletes</span></div>
        <div className="admin-metric"><Activity size={18}/><strong>{counts.teams}</strong><span>Teams</span></div>
        <div className="admin-metric"><Trophy size={18}/><strong>{counts.competitions}</strong><span>Competitions</span></div>
        <div className="admin-metric"><ClipboardList size={18}/><strong>{counts.matches}</strong><span>Matches</span></div>
        <div className="admin-metric"><ShieldCheck size={18}/><strong>{counts.records}</strong><span>Records</span></div>
        <div className="admin-metric"><BookOpen size={18}/><strong>{counts.articles}</strong><span>Articles</span></div>
      </div>
      <p className="admin-total"><Database size={14}/> {totalRecords} stored records across the admin overview.</p>
      {canManageEditorial && <Link to="/admin/ai" className="admin-ai-entry"><Sparkles size={17}/> Open AI editorial assistant <span>Draft, summarise and translate permitted source material</span></Link>}

      {canManageSports && <AdminDataManager />}
      {canManageSports && <AdminReviewQueue />}
      {canManageSports && <AdminRelationshipManager />}
      {canManageSports && <AdminSupportInbox />}

      {canManageSports && (
        <section className="content-card admin-section">
          <div className="admin-section-title"><div><span className="eyebrow">SPORT CONFIGURATION</span><h2>Sports registry</h2></div><span>{sports.length} sports</span></div>
          <div className="admin-sport-pills">{sports.map((sport) => <span key={sport.id}>{sport.name?.en ?? sport.slug}</span>)}</div>
          <form onSubmit={addSport} className="admin-form admin-grid-form">
            <label>English name<input value={sportNameEn} onChange={(event) => { setSportNameEn(event.target.value); if (!sportSlug) setSportSlug(makeSlug(event.target.value)); }} required/></label>
            <label>Hindi name<input value={sportNameHi} onChange={(event) => setSportNameHi(event.target.value)} required/></label>
            <label>URL slug<input value={sportSlug} onChange={(event) => setSportSlug(makeSlug(event.target.value))} required/></label>
            <label>Format<select value={sportCategory} onChange={(event) => setSportCategory(event.target.value as SportCategory)}><option value="team">Team sport</option><option value="individual">Individual sport</option><option value="mixed">Mixed format</option></select></label>
            <button className="admin-primary-button" disabled={busy}>Add sport</button>
          </form>
        </section>
      )}

      {canManageEditorial && (
        <section className="content-card admin-section">
          <div className="admin-section-title"><div><span className="eyebrow">EDITORIAL DESK</span><h2>New article draft</h2></div></div>
          <form onSubmit={addArticle} className="admin-form">
            <div className="admin-grid-form">
              <label>Title<input value={articleTitle} onChange={(event) => { setArticleTitle(event.target.value); if (!articleSlug) setArticleSlug(makeSlug(event.target.value)); }} required/></label>
              <label>URL slug<input value={articleSlug} onChange={(event) => setArticleSlug(makeSlug(event.target.value))} required/></label>
              <label>Author display name<input value={authorName} onChange={(event) => setAuthorName(event.target.value)} required/></label>
              <label>Category<select value={articleCategory} onChange={(event) => setArticleCategory(event.target.value)}><option value="analysis">Analysis</option><option value="news">News</option><option value="preview">Preview</option><option value="review">Review</option><option value="profile">Athlete profile</option><option value="history">Sports history</option><option value="opinion">Opinion</option></select></label>
            </div>
            <label>Excerpt<textarea value={articleExcerpt} onChange={(event) => setArticleExcerpt(event.target.value)} rows={2}/></label>
            <label>Article body (Markdown)<textarea value={articleBody} onChange={(event) => setArticleBody(event.target.value)} rows={8} required/></label>
            <button className="admin-primary-button" disabled={busy}>Save draft</button>
          </form>
        </section>
      )}

      {canManageEditorial && (
        <section className="content-card admin-section">
          <div className="admin-section-title"><div><span className="eyebrow">WORK QUEUE</span><h2>Recent articles</h2></div><span>{articles.length} shown</span></div>
          {articles.length === 0 ? <p className="search-hint">No articles have been added yet.</p> : (
            <div className="admin-article-list">
              {articles.map((article) => <div className="admin-article-row" key={article.id}>
                <div><strong>{article.title}</strong><small>/{article.slug} · {article.status}</small></div>
                <div className="admin-article-actions">
                  {article.status === "draft" && <button className="admin-secondary-button" onClick={() => void changeArticleStatus(article, "review")} disabled={busy}>Send to review</button>}
                  {article.status === "review" && <button className="admin-primary-button" onClick={() => void changeArticleStatus(article, "published")} disabled={busy}><CheckCircle2 size={14}/> Publish</button>}
                </div>
              </div>)}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
