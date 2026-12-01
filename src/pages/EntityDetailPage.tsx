import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CalendarDays, ExternalLink, MapPin, ShieldCheck, Trophy } from "lucide-react";
import EmptyState from "../components/EmptyState";
import { SafeMarkdown } from "../components/SafeMarkdown";
import { supabase } from "../lib/supabase";

export type DetailEntity = "sport" | "athlete" | "team" | "tournament" | "match" | "article";
type DetailRecord = Record<string, unknown>;
type DetailSource = { display_name?: string; public_url?: string | null } | null;

const titles: Record<DetailEntity, { en: string; hi: string }> = {
  sport: { en: "Sport", hi: "खेल" },
  athlete: { en: "Athlete profile", hi: "खिलाड़ी प्रोफ़ाइल" },
  team: { en: "Team profile", hi: "टीम प्रोफ़ाइल" },
  tournament: { en: "Tournament", hi: "टूर्नामेंट" },
  match: { en: "Match centre", hi: "मैच सेंटर" },
  article: { en: "Sportmitr story", hi: "Sportmitr लेख" },
};

function record(value: unknown): DetailRecord {
  if (Array.isArray(value)) return record(value[0]);
  return value && typeof value === "object" ? value as DetailRecord : {};
}

function localText(value: unknown, language: string): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  const object = record(value);
  for (const candidate of [object[language], object.en, object.title, object.summary, object.display, object.value]) {
    if (typeof candidate === "string" || typeof candidate === "number") return String(candidate);
  }
  return "";
}

function prettyLabel(value: string): string {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function readable(value: unknown, language: string): string {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map((item) => readable(item, language)).filter(Boolean).join(" · ");
  const object = record(value);
  const localized = localText(object, language);
  if (localized) return localized;
  return Object.entries(object)
    .filter(([, item]) => item !== null && item !== undefined && typeof item !== "object")
    .map(([key, item]) => prettyLabel(key) + ": " + String(item))
    .join(" · ");
}

function list(value: unknown): DetailRecord[] {
  return Array.isArray(value) ? value.map(record) : [];
}

function sourceOf(row: DetailRecord): DetailSource {
  const value = Array.isArray(row.source) ? row.source[0] : row.source;
  return value && typeof value === "object" ? value as DetailSource : null;
}

export default function EntityDetailPage({ entity }: { entity: DetailEntity }) {
  const { slug } = useParams();
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage?.startsWith("hi") ? "hi" : "en";
  const [item, setItem] = useState<DetailRecord | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setItem(null);
      setFailed(false);
      if (!supabase || !slug) {
        setLoading(false);
        return;
      }
      setLoading(true);

      let data: unknown = null;
      let error: { message: string } | null = null;

      if (entity === "sport") {
        const response = await supabase.from("sports")
          .select("slug,name,description,category,display_order")
          .eq("slug", slug).eq("is_active", true).maybeSingle();
        data = response.data; error = response.error;
      } else if (entity === "athlete") {
        const response = await supabase.from("athletes")
          .select("slug,full_name,display_name,nationality_code,birth_date,biography,discipline,position,profile,image_object_key,updated_at,source:data_sources(display_name,public_url),team_memberships(membership_role,started_on,ended_on,is_current,teams(name,slug))")
          .eq("slug", slug).eq("is_active", true).eq("verification_status", "verified").maybeSingle();
        data = response.data; error = response.error;
      } else if (entity === "team") {
        const response = await supabase.from("teams")
          .select("slug,name,short_name,country_code,profile,logo_object_key,updated_at,source:data_sources(display_name,public_url),team_memberships(membership_role,shirt_number,is_current,athletes(full_name,slug,display_name))")
          .eq("slug", slug).eq("is_active", true).eq("verification_status", "verified").maybeSingle();
        data = response.data; error = response.error;
      } else if (entity === "tournament") {
        const response = await supabase.from("competitions")
          .select("slug,name,description,competition_format,governing_body,country_code,updated_at,source:data_sources(display_name,public_url),sports(name,slug),competition_participants(participant_type,entry_status,group_name,seed_number,final_position,points,teams(name,slug),athletes(full_name,slug,display_name))")
          .eq("slug", slug).eq("is_active", true).eq("verification_status", "verified").maybeSingle();
        data = response.data; error = response.error;
      } else if (entity === "match") {
        const response = await supabase.from("matches")
          .select("slug,status,scheduled_at,started_at,completed_at,round_name,venue,result,score_summary,sport_data,source_updated_at,updated_at,sports(name,slug),competitions(name,slug),source:data_sources(display_name,public_url),match_participants(participant_order,role,score,outcome,teams(name,short_name),athletes(full_name)),match_statistics(segment_key,statistics,schema_version),match_events(event_key,event_type,period_key,elapsed_seconds,display_clock,sequence_number,outcome,details)")
          .eq("slug", slug).eq("is_public", true).eq("verification_status", "verified").maybeSingle();
        data = response.data; error = response.error;
      } else {
        const response = await supabase.from("articles")
          .select("slug,title,excerpt,body_markdown,category,author_display_name,published_at,hero_object_key,sport_id,related_athlete_id,related_team_id,related_competition_id,article_sources(citation_url,citation_title,citation_note,display_order,data_sources(display_name,public_url))")
          .eq("slug", slug).eq("status", "published").lte("published_at", new Date().toISOString()).maybeSingle();
        data = response.data; error = response.error;
      }

      if (!active) return;
      if (error) setFailed(true);
      else setItem(data ? record(data) : null);
      setLoading(false);
    };

    void load();
    return () => { active = false; };
  }, [entity, slug]);

  if (loading) {
    return <div className="standard-page"><div className="content-card"><p className="search-hint">Loading verified information…</p></div></div>;
  }

  if (failed) {
    return <div className="standard-page"><div className="content-card"><EmptyState title="Could not load this page" body="The Sportmitr database could not return this verified record. Please try again later."/></div></div>;
  }

  if (!item) {
    return <div className="standard-page"><div className="page-intro"><span className="eyebrow">{titles[entity][language]}</span><h1>{slug?.split("-").join(" ")}</h1></div><div className="content-card"><EmptyState body="This record is not published or verified yet, or it does not exist in Sportmitr."/></div></div>;
  }

  const title = entity === "athlete"
    ? localText(item.display_name, language) || localText(item.full_name, language)
    : entity === "article"
      ? localText(item.title, language)
      : localText(item.name, language) || localText(item.short_name, language) || localText(item.slug, language);
  const source = sourceOf(item);
  const profile = record(item.profile);
  const biography = readable(item.biography, language);
  const description = readable(item.description, language);
  const participants = list(item.match_participants).sort((a, b) => Number(a.participant_order) - Number(b.participant_order));
  const statistics = list(item.match_statistics);
  const events = list(item.match_events).sort((a, b) => Number(a.sequence_number) - Number(b.sequence_number));
  const memberships = list(item.team_memberships);
  const tournamentParticipants = list(item.competition_participants);
  const citations = list(item.article_sources);
  const sports = record(item.sports);
  const competition = record(item.competitions);
  const venue = record(item.venue);
  const resultText = readable(item.result, language);
  const scoreSummaryText = readable(item.score_summary, language);
  const articleExcerpt = readable(item.excerpt, language);
  const birthDate = readable(item.birth_date, language);
  const updatedAt = readable(item.updated_at, language);
  const matchSportData = record(item.sport_data);
  const matchLocalDate = typeof matchSportData.source_local_date === "string" ? matchSportData.source_local_date : "";
  const matchLocalTime = typeof matchSportData.source_local_time === "string" ? matchSportData.source_local_time : "";
  const matchTimezone = typeof matchSportData.source_timezone_offset === "string" ? matchSportData.source_timezone_offset : "source time";
  const matchDateValue = matchLocalDate ? `${matchLocalDate}T12:00:00Z` : String(item.scheduled_at ?? "");
  const matchDateLabel = matchDateValue ? new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(matchDateValue)) : "Schedule not published";

  return (
    <div className="standard-page detail-page">
      <div className="page-intro">
        <span className="eyebrow">{titles[entity][language]}</span>
        <h1>{title || titles[entity][language]}</h1>
        {(entity === "athlete" || entity === "team") && (
          <p>{[readable(item.position, language), readable(item.discipline, language), readable(item.nationality_code ?? item.country_code, language)].filter(Boolean).join(" · ")}</p>
        )}
        {entity === "tournament" && <p>{[readable(item.competition_format, language), readable(item.governing_body, language), readable(item.country_code, language)].filter(Boolean).join(" · ")}</p>}
        {entity === "sport" && <p>{readable(item.category, language)} sport</p>}
        {entity === "match" && <p>{[localText(sports.name, language), localText(competition.name, language), readable(item.status, language)].filter(Boolean).join(" · ")}</p>}
        {entity === "article" && <p>{[readable(item.category, language), readable(item.author_display_name, language), readable(item.published_at, language)].filter(Boolean).join(" · ")}</p>}
      </div>

      {entity === "match" && (
        <section className="detail-section content-card">
          <div className="detail-section-heading"><Trophy size={17}/><h2>Match scoreboard</h2></div>
          {participants.length === 0 ? <EmptyState compact body="Participant details have not been published for this match."/> : (
            <div className="detail-participants">
              {participants.map((participant, index) => {
                const team = record(participant.teams);
                const athlete = record(participant.athletes);
                const participantTitle = localText(team.name, language) || localText(team.short_name, language) || localText(athlete.full_name, language) || "Participant";
                const participantRole = readable(participant.role, language);
                return <div className="detail-participant" key={String(participant.participant_order ?? index)}>
                  <span><strong>{participantTitle}</strong>{participantRole && <small>{participantRole}</small>}</span>
                  <span className="detail-score">{readable(participant.score, language) || readable(participant.outcome, language)}</span>
                </div>;
              })}
            </div>
          )}
          <div className="detail-meta">
            <span><CalendarDays size={14}/>{matchDateLabel}{matchLocalTime ? ` · ${matchLocalTime} (${matchTimezone})` : ""}</span>
            {Object.keys(venue).length > 0 && <span><MapPin size={14}/>{readable(venue, language)}</span>}
          </div>
          {resultText && <p className="detail-description">{resultText}</p>}
          {scoreSummaryText && <p className="detail-description">{scoreSummaryText}</p>}
        </section>
      )}

      {entity === "article" && (
        <section className="detail-section content-card article-body">
          {articleExcerpt && <p className="article-excerpt">{articleExcerpt}</p>}
          <SafeMarkdown source={String(item.body_markdown ?? "")} />
        </section>
      )}

      {(entity === "sport" || entity === "tournament") && description && (
        <section className="detail-section content-card"><h2>Overview</h2><p className="detail-description">{description}</p></section>
      )}

      {(entity === "athlete" || entity === "team") && (biography || Object.keys(profile).length > 0) && (
        <section className="detail-section content-card">
          <h2>Profile</h2>
          {biography && <p className="detail-description">{biography}</p>}
          {Object.entries(profile).map(([key, value]) => {
            const readableValue = readable(value, language);
            if (!readableValue) return null;
            return <div className="profile-row" key={key}><span>{prettyLabel(key)}</span><strong>{readableValue}</strong></div>;
          })}
          {entity === "athlete" && birthDate && <div className="profile-row"><span>Date of birth</span><strong>{birthDate}</strong></div>}
        </section>
      )}

      {statistics.length > 0 && (
        <section className="detail-section content-card">
          <h2>Match statistics</h2>
          {statistics.map((stat, index) => (
            <div className="statistics-panel" key={String(stat.segment_key ?? index)}>
              <h3>{prettyLabel(String(stat.segment_key ?? "Overall"))}</h3>
              {Object.entries(record(stat.statistics)).map(([key, value]) => (
                <div className="profile-row" key={key}><span>{prettyLabel(key)}</span><strong>{readable(value, language)}</strong></div>
              ))}
            </div>
          ))}
        </section>
      )}

 
      {(entity === "athlete" || entity === "team") && memberships.length > 0 && (
        <section className="detail-section content-card">
          <h2>{entity === "athlete" ? "Team history" : "Squad"}</h2>
          <div className="detail-related-list">
            {memberships.map((membership, index) => {
              const relatedTeam = record(membership.teams);
              const relatedAthlete = record(membership.athletes);
              const relatedName = entity === "athlete"
                ? localText(relatedTeam.name, language) || localText(relatedTeam.slug, language)
                : localText(relatedAthlete.display_name, language) || localText(relatedAthlete.full_name, language);
              const relatedSlug = entity === "athlete" ? relatedTeam.slug : relatedAthlete.slug;
              const href = entity === "athlete" ? "/teams/" + String(relatedSlug ?? "") : "/athletes/" + String(relatedSlug ?? "");
              const meta = [
                readable(membership.membership_role, language),
                readable(membership.shirt_number, language),
                membership.is_current === true ? "Current" : "",
                readable(membership.started_on, language),
                readable(membership.ended_on, language),
              ].filter(Boolean).join(" · ");
              return relatedSlug
                ? <Link className="detail-related-row" to={href} key={String(relatedSlug)}><strong>{relatedName || "Related profile"}</strong><small>{meta}</small></Link>
                : <div className="detail-related-row" key={String(index)}><strong>{relatedName || "Related profile"}</strong><small>{meta}</small></div>;
            })}
          </div>
        </section>
      )}

      {entity === "tournament" && tournamentParticipants.length > 0 && (
        <section className="detail-section content-card">
          <h2>Participants</h2>
          <div className="detail-related-list">
            {tournamentParticipants.map((participant, index) => {
              const team = record(participant.teams);
              const athlete = record(participant.athletes);
              const isTeam = participant.participant_type === "team";
              const participantName = isTeam
                ? localText(team.name, language) || localText(team.slug, language)
                : localText(athlete.display_name, language) || localText(athlete.full_name, language);
              const participantSlug = isTeam ? team.slug : athlete.slug;
              const href = (isTeam ? "/teams/" : "/athletes/") + String(participantSlug ?? "");
              const meta = [
                readable(participant.entry_status, language),
                readable(participant.group_name, language),
                readable(participant.seed_number, language) ? "Seed " + readable(participant.seed_number, language) : "",
                readable(participant.final_position, language) ? "Place " + readable(participant.final_position, language) : "",
                readable(participant.points, language) ? "Points " + readable(participant.points, language) : "",
              ].filter(Boolean).join(" · ");
              return participantSlug
                ? <Link className="detail-related-row" to={href} key={String(participantSlug)}><strong>{participantName || "Participant"}</strong><small>{meta}</small></Link>
                : <div className="detail-related-row" key={String(index)}><strong>{participantName || "Participant"}</strong><small>{meta}</small></div>;
            })}
          </div>
        </section>
      )}

      {entity === "match" && events.length > 0 && (
        <section className="detail-section content-card">
          <h2>Match timeline</h2>
          <div className="match-timeline">
            {events.map((event, index) => (
              <div className="match-timeline-event" key={String(event.event_key ?? index)}>
                <span className="timeline-time">{readable(event.display_clock, language) || readable(event.elapsed_seconds, language)}</span>
                <span className="timeline-dot" />
                <div><strong>{prettyLabel(String(event.event_type ?? "Event"))}</strong><small>{[readable(event.period_key, language), readable(event.outcome, language), readable(event.details, language)].filter(Boolean).join(" · ")}</small></div>
              </div>
            ))}
          </div>
        </section>
      )}

      {entity === "article" && citations.length > 0 && (
        <section className="detail-section content-card">
          <h2>Sources & references</h2>
          <div className="detail-related-list">
            {citations.map((citation, index) => {
              const dataSource = record(citation.data_sources);
              const referenceTitle = readable(citation.citation_title, language) || readable(dataSource.display_name, language) || "Reference";
              const referenceUrl = String(citation.citation_url ?? dataSource.public_url ?? "");
              const note = readable(citation.citation_note, language);
              return <div className="detail-related-row" key={String(index)}>
                <strong>{referenceTitle}</strong>
                {note && <small>{note}</small>}
                {referenceUrl && <a href={referenceUrl} target="_blank" rel="noreferrer" className="detail-inline-link"><ExternalLink size={12}/> Open reference</a>}
              </div>;
            })}
          </div>
        </section>
      )}

      {source && (
        <p className="detail-source"><ShieldCheck size={14}/> Source: {source.display_name}
          {source.public_url && <a href={source.public_url} target="_blank" rel="noreferrer"><ExternalLink size={12}/> Open source</a>}
        </p>
      )}
      {updatedAt && <p className="detail-updated">Last updated: {new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(updatedAt))}</p>}
      <Link to="/" className="detail-back">← {language === "hi" ? "होम पर लौटें" : "Back to Sportmitr"}</Link>
    </div>
  );
}
