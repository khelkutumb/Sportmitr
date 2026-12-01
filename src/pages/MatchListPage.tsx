import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { CalendarClock, MapPin, Radio, Trophy } from "lucide-react";
import EmptyState from "../components/EmptyState";
import { supabase } from "../lib/supabase";

export type MatchListMode = "live" | "upcoming" | "results";

type LocalizedName = Record<string, string> | null;
type Participant = {
  participant_order: number;
  score: Record<string, unknown> | string | number | null;
  outcome: string | null;
  teams: { name: LocalizedName; short_name: string | null } | null;
  athletes: { full_name: string } | null;
};
type MatchSource = { display_name?: string; attribution_text?: string | null; public_url?: string | null } | null;
type MatchRow = {
  id: string;
  slug: string;
  status: string;
  scheduled_at: string | null;
  completed_at: string | null;
  venue: Record<string, unknown> | null;
  result: Record<string, unknown> | null;
  score_summary: Record<string, unknown> | string | null;
  sports: { slug: string; name: LocalizedName } | null;
  match_participants: Participant[];
  source: MatchSource;
};

const titleByMode: Record<MatchListMode, string> = {
  live: "Live scores",
  upcoming: "Upcoming matches",
  results: "Recent results",
};
const descriptionByMode: Record<MatchListMode, string> = {
  live: "Live match centres from verified sources.",
  upcoming: "Fixtures with confirmed start times and competition details.",
  results: "Completed matches and their verified results.",
};

function localized(value: LocalizedName, language: string): string {
  if (!value) return "Sport";
  return value[language] ?? value.en ?? Object.values(value)[0] ?? "Sport";
}

function displayValue(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    for (const key of ["display", "summary", "text", "score", "value"]) {
      if (typeof record[key] === "string" || typeof record[key] === "number") {
        return String(record[key]);
      }
    }
  }
  return "";
}

function participantName(participant: Participant, language: string): string {
  if (participant.teams) {
    return localized(participant.teams.name, language) || participant.teams.short_name || "Team";
  }
  return participant.athletes?.full_name ?? "Athlete";
}

export default function MatchListPage({ mode }: { mode: MatchListMode }) {
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage?.startsWith("hi") ? "hi" : "en";

  useEffect(() => {
    let active = true;
    const load = async () => {
      const client = supabase;
      if (!client) { setLoading(false); return; }
      setLoading(true);
      setError(false);
      try {
        let request = client
          .from("matches")
          .select("id,slug,status,scheduled_at,completed_at,venue,result,score_summary,sports(slug,name),source:data_sources(display_name,attribution_text,public_url),match_participants(participant_order,score,outcome,teams(name,short_name),athletes(full_name))")
          .eq("is_public", true)
          .eq("verification_status", "verified");

        if (mode === "live") {
          request = request.eq("status", "live");
        } else if (mode === "upcoming") {
          request = request.in("status", ["scheduled", "delayed"]).gte("scheduled_at", new Date().toISOString()).order("scheduled_at", { ascending: true });
        } else {
          request = request.eq("status", "completed").order("completed_at", { ascending: false });
        }

        const { data, error: queryError } = await request.limit(30);
        if (queryError) throw queryError;
        if (!active) return;
        setMatches((data ?? []) as unknown as MatchRow[]);
      } catch {
        if (!active) return;
        setError(true);
        setMatches([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => { active = false; };
  }, [mode, retry]);

  const dateLocale = language === "hi" ? "hi-IN" : "en-IN";

  return (
    <div className="standard-page">
      <div className="page-intro">
        <span className="eyebrow">MATCH CENTRE</span>
        <h1>{titleByMode[mode]}</h1>
        <p>{descriptionByMode[mode]}</p>
      </div>
      {loading ? (
        <div className="content-card"><p className="search-hint">Loading verified match information…</p></div>
      ) : error ? (
        <div className="content-card"><EmptyState title="Could not load matches" body="The match service is temporarily unavailable. Your screen has not been filled with placeholder scores."/><button type="button" className="retry-button" onClick={() => setRetry(value => value + 1)}>Try again</button></div>
      ) : matches.length === 0 ? (
        <div className="content-card">
          <EmptyState body="No verified matches are available in this section yet. Sportmitr will show fixtures and results after a licensed or official data source is connected."/>
        </div>
      ) : (
        <div className="match-list">
          {matches.map((match) => {
            const participants = [...(match.match_participants ?? [])].sort((a,b) => a.participant_order - b.participant_order);
            const venue = match.venue?.name ?? match.venue?.city ?? match.venue?.ground;
            const venueLabel = venue == null ? "" : String(venue);
            const resultLabel = match.result?.summary == null ? "" : String(match.result.summary);
            const score = displayValue(match.score_summary);
            const dateValue = mode === "results" ? match.completed_at ?? match.scheduled_at : match.scheduled_at;
            const dateLabel = dateValue
              ? new Intl.DateTimeFormat(dateLocale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(dateValue))
              : "Time to be confirmed";
            return (
              <motion.div className="match-card-motion" key={match.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -2 }} whileTap={{ scale: 0.99 }} transition={{ duration: 0.16 }}>
              <Link className="match-card" to={"/matches/" + match.slug}>
                <div className="match-card-top">
                  <span className="match-sport">{localized(match.sports?.name ?? null, language)}</span>
                  <span className={"match-status status-" + match.status}><Radio size={12}/>{match.status.replaceAll("_", " ")}</span>
                </div>
                <div className="match-card-body">
                  <div className="match-participants">
                    {participants.length ? participants.map((participant) => (
                      <div className="match-participant" key={participant.participant_order}>
                        <strong>{participantName(participant, language)}</strong>
                        <span>{displayValue(participant.score)}</span>
                      </div>
                    )) : <span className="muted-line">Participants not listed</span>}
                  </div>
                  {score && <div className="match-summary">{score}</div>}
                </div>
                <div className="match-card-footer">
                  <span><CalendarClock size={13}/>{dateLabel}</span>
                  {venueLabel && <span><MapPin size={13}/>{venueLabel}</span>}
                  {resultLabel && <span><Trophy size={13}/>{resultLabel}</span>}
                  {(match.source?.attribution_text || match.source?.display_name) && <span aria-label="Data source">{match.source.attribution_text || "Source: " + match.source.display_name}</span>}
                </div>
              </Link>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
