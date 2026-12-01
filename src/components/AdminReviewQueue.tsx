import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ClipboardCheck, XCircle } from "lucide-react";
import EmptyState from "./EmptyState";
import { supabase } from "../lib/supabase";

type ReviewTable = "athletes" | "teams" | "competitions" | "matches" | "records" | "rankings" | "team_memberships" | "competition_participants";
type ReviewKind = "Athlete" | "Team" | "Competition" | "Match" | "Record" | "Ranking" | "Team membership" | "Competition entry";
type ReviewItem = { id: string; table: ReviewTable; kind: ReviewKind; title: string; detail: string };

function localized(value: unknown): string {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const item = value as Record<string, unknown>;
  return typeof item.en === "string" ? item.en : typeof item.hi === "string" ? item.hi : "";
}

function relatedName(value: unknown): string {
  const relation = Array.isArray(value) ? value[0] : value;
  if (!relation || typeof relation !== "object") return "";
  const item = relation as Record<string, unknown>;
  return localized(item.name) || (typeof item.full_name === "string" ? item.full_name : "");
}

export default function AdminReviewQueue() {
  const client = supabase;
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(Boolean(client));
  const [busyId, setBusyId] = useState("");
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    if (!client) return;
    setLoading(true);
    const [athletes, teams, competitions, matches, records, rankings, memberships, entries] = await Promise.all([
      client.from("athletes").select("id,full_name,slug,discipline").eq("verification_status", "pending").limit(30),
      client.from("teams").select("id,name,slug,short_name").eq("verification_status", "pending").limit(30),
      client.from("competitions").select("id,name,slug,competition_format").eq("verification_status", "pending").limit(30),
      client.from("matches").select("id,slug,status,scheduled_at,score_summary,sport_data,match_participants(participant_order,teams(name,short_name))").eq("verification_status", "pending").order("scheduled_at", { ascending: true }).limit(100),
      client.from("records").select("id,title,record_scope,achieved_on,value").eq("verification_status", "pending").limit(30),
      client.from("rankings").select("id,ranking_title,ranking_date,rank_number").eq("verification_status", "pending").limit(30),
      client.from("team_memberships").select("id,membership_role,athletes(full_name),teams(name)").eq("verification_status", "pending").limit(30),
      client.from("competition_participants").select("id,group_name,seed_number,participant_type,teams(name),athletes(full_name),competitions(name)").eq("verification_status", "pending").limit(30),
    ]);

    const queryErrors = [athletes, teams, competitions, matches, records, rankings, memberships, entries].filter((result) => result.error);
    if (queryErrors.length) {
      setItems([]);
      setLoading(false);
      setNotice("Some review records could not be loaded. Check admin access and database relationships, then refresh.");
      return;
    }

    const next: ReviewItem[] = [
      ...(athletes.data ?? []).map((row) => ({ id: row.id, table: "athletes" as const, kind: "Athlete" as const, title: row.full_name, detail: [row.slug, row.discipline].filter(Boolean).join(" · ") })),
      ...(teams.data ?? []).map((row) => ({ id: row.id, table: "teams" as const, kind: "Team" as const, title: localized(row.name) || row.short_name || row.slug, detail: row.slug })),
      ...(competitions.data ?? []).map((row) => ({ id: row.id, table: "competitions" as const, kind: "Competition" as const, title: localized(row.name) || row.slug, detail: [row.slug, row.competition_format].filter(Boolean).join(" · ") })),
      ...(matches.data ?? []).map((row) => {
        const participants = [...(row.match_participants ?? [])].sort((a, b) => a.participant_order - b.participant_order);
        const names = participants.map((participant) => {
          const team = Array.isArray(participant.teams) ? participant.teams[0] : participant.teams;
          return localized(team?.name) || team?.short_name || "Team";
        }).join(" vs ");
        const score = row.score_summary && typeof row.score_summary === "object" && typeof row.score_summary.display === "string" ? row.score_summary.display : "";
        const sourceFile = row.sport_data && typeof row.sport_data === "object" && typeof row.sport_data.source_dataset === "string" ? row.sport_data.source_dataset : "";
        const matchDate = row.scheduled_at?.slice(0, 10) ?? "";
        const statusUnverified = row.sport_data && typeof row.sport_data === "object" && row.sport_data.source_status_unverified === true;
        const statusLabel = statusUnverified ? "No full-time result · status unverified" : row.status;
        return { id: row.id, table: "matches" as const, kind: "Match" as const, title: names || row.slug, detail: [statusLabel, matchDate, score, sourceFile].filter(Boolean).join(" · ") };
      }),
      ...(records.data ?? []).map((row) => ({ id: row.id, table: "records" as const, kind: "Record" as const, title: localized(row.title) || row.id, detail: [row.record_scope, row.achieved_on, localized(row.value)].filter(Boolean).join(" · ") })),
      ...(rankings.data ?? []).map((row) => ({ id: row.id, table: "rankings" as const, kind: "Ranking" as const, title: localized(row.ranking_title) || "Ranking entry", detail: ["Rank " + row.rank_number, row.ranking_date].join(" · ") })),
      ...(memberships.data ?? []).map((row) => ({ id: row.id, table: "team_memberships" as const, kind: "Team membership" as const, title: relatedName(row.athletes) || "Athlete roster entry", detail: [relatedName(row.teams), row.membership_role].filter(Boolean).join(" · ") })),
      ...(entries.data ?? []).map((row) => ({ id: row.id, table: "competition_participants" as const, kind: "Competition entry" as const, title: relatedName(row.teams) || relatedName(row.athletes) || "Competition entrant", detail: [relatedName(row.competitions), row.participant_type, row.group_name, row.seed_number ? "Seed " + row.seed_number : ""].filter(Boolean).join(" · ") })),
    ];
    setItems(next);
    setLoading(false);
  }, [client]);

  useEffect(() => {
    void refresh().catch(() => { setLoading(false); setNotice("Could not load pending records."); });
  }, [refresh]);

  async function decide(item: ReviewItem, approve: boolean) {
    if (!client) return;
    setBusyId(item.id);
    setNotice("");
    try {
      // Ask Supabase Auth for the validated user ID; never trust a client-editable profile field for audit attribution.
      const { data: authData, error: authError } = await client.auth.getUser();
      if (authError) throw authError;
      const actorId = authData.user?.id;
      if (!actorId) throw new Error("Your session has expired. Sign in again.");

      const verificationStatus = approve ? "verified" : "rejected";
      let error: { message: string } | null = null;

      if (item.table === "matches") {
        const result = await client.from("matches").update({
          verification_status: verificationStatus,
          is_public: approve,
        }).eq("id", item.id);
        error = result.error;
      } else if (item.table === "records") {
        const result = await client.from("records").update({
          verification_status: verificationStatus,
          verified_by: approve ? actorId : null,
          verified_at: approve ? new Date().toISOString() : null,
        }).eq("id", item.id);
        error = result.error;
      } else {
        const result = await client.from(item.table).update({ verification_status: verificationStatus }).eq("id", item.id);
        error = result.error;
      }
      if (error) throw error;

      setNotice(approve ? item.kind + " verified." : item.kind + " rejected.");
      await refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not update this record.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="content-card admin-section admin-review-queue">
      <div className="admin-section-title">
        <div><span className="eyebrow">QUALITY CONTROL</span><h2>Verification queue</h2></div>
        <span><ClipboardCheck size={13}/>{items.length} shown</span>
      </div>
      {notice && <p className="admin-notice" role="status">{notice}</p>}
      {loading ? <p className="search-hint">Loading pending records…</p>
        : items.length === 0 ? <EmptyState compact title="No pending records" body="New entries from the sports data desk will appear here for verification."/>
        : <div className="admin-review-list">{items.map((item) => (
          <div className="admin-review-row" key={item.table + ":" + item.id}>
            <div className="admin-review-copy"><span>{item.kind}</span><strong>{item.title}</strong><small>{item.detail}</small></div>
            <div className="admin-review-actions">
              <button className="admin-primary-button" onClick={() => void decide(item, true)} disabled={Boolean(busyId)}><CheckCircle2 size={13}/> Verify</button>
              <button className="admin-secondary-button" onClick={() => void decide(item, false)} disabled={Boolean(busyId)}><XCircle size={13}/> Reject</button>
            </div>
          </div>
        ))}</div>}
    </section>
  );
}
