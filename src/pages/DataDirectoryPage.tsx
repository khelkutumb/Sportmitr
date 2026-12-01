import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { CalendarDays, FileText, Medal, ShieldCheck, Trophy, Users } from "lucide-react";
import EmptyState from "../components/EmptyState";
import { pageDetails, type PageKey } from "../data/pages";
import { supabase } from "../lib/supabase";

type Row = Record<string, unknown>;

type DirectoryConfig = {
  table: string;
  select: string;
  route: string;
  orderBy: string;
};

const configs: Partial<Record<PageKey, DirectoryConfig>> = {
  athletes: { table: "athletes", select: "slug,full_name,nationality_code,discipline,position", route: "/athletes/", orderBy: "full_name" },
  teams: { table: "teams", select: "slug,name,short_name,country_code", route: "/teams/", orderBy: "slug" },
  tournaments: { table: "competitions", select: "slug,name,competition_format,country_code", route: "/tournaments/", orderBy: "slug" },
  articles: { table: "articles", select: "slug,title,excerpt,category,published_at", route: "/articles/", orderBy: "published_at" },
  news: { table: "articles", select: "slug,title,excerpt,category,published_at", route: "/articles/", orderBy: "published_at" },
};

function textValue(value: unknown, language: string): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    for (const candidate of [record[language], record.en, record.title, record.summary, record.display, record.value, record.name, record.city, record.ground]) {
      if (typeof candidate === "string" || typeof candidate === "number") return String(candidate);
    }
  }
  return "";
}

function titleFor(row: Row, key: PageKey, language: string): string {
  if (key === "athletes") return textValue(row.full_name, language) || "Athlete";
  if (key === "teams" || key === "tournaments") {
    return textValue(row.name, language) || textValue(row.short_name, language) || "Untitled";
  }
  if (key === "articles" || key === "news") return textValue(row.title, language) || "Untitled story";
  if (key === "records" || key === "achievements") return textValue(row.title, language) || "Verified record";
  if (key === "rankings") return textValue(row.ranking_title, language) || "Official ranking";
  return textValue(row.title, language) || textValue(row.name, language) || "Sportmitr";
}

function descriptionFor(row: Row, key: PageKey, language: string): string {
  if (key === "athletes") return [row.position, row.discipline, row.nationality_code].filter(Boolean).join(" · ");
  if (key === "teams") return [row.short_name, row.country_code].filter(Boolean).join(" · ");
  if (key === "tournaments") return [row.competition_format, row.country_code].filter(Boolean).join(" · ");
  if (key === "articles" || key === "news") return textValue(row.excerpt, language) || textValue(row.category, language);
  if (key === "records" || key === "achievements") {
    const value = textValue(row.value, language);
    const scope = textValue(row.record_scope, language);
    return [value, scope, textValue(row.achieved_on, language)].filter(Boolean).join(" · ");
  }
  if (key === "rankings") return [textValue(row.rank_number, language) ? "Rank " + textValue(row.rank_number, language) : "", textValue(row.points, language), textValue(row.ranking_date, language)].filter(Boolean).join(" · ");
  return "";
}

function hrefFor(row: Row, key: PageKey, route: string): string {
  const slug = textValue(row.slug, "en");
  return slug ? route + slug : "/" + key;
}

export default function DataDirectoryPage({ pageKey }: { pageKey: PageKey }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [failed, setFailed] = useState(false);
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage?.startsWith("hi") ? "hi" : "en";
  const detail = pageDetails[pageKey];

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setLoading(false);
      return;
    }

    let active = true;
    const load = async () => {
      setLoading(true);
      setFailed(false);
      try {
        let response;
        const config = configs[pageKey];

        if (config) {
          let query = client.from(config.table).select(config.select);
          if (config.table === "athletes" || config.table === "teams" || config.table === "competitions") {
            query = query.eq("is_active", true).eq("verification_status", "verified");
          }
          if (config.table === "articles") {
            query = query.eq("status", "published").lte("published_at", new Date().toISOString());
            if (pageKey === "news") query = query.eq("category", "news");
          }
          response = await query.order(config.orderBy, { ascending: config.orderBy !== "published_at" }).limit(50);
        } else if (pageKey === "records" || pageKey === "achievements") {
          response = await client.from("records")
            .select("id,title,value,record_scope,achieved_on,holder_type")
            .eq("verification_status", "verified")
            .order("achieved_on", { ascending: false }).limit(50);
        } else if (pageKey === "rankings") {
          response = await client.from("rankings")
            .select("id,ranking_title,ranking_date,rank_number,points,entity_type")
            .eq("verification_status", "verified")
            .order("rank_number", { ascending: true }).limit(50);
        } else if (pageKey === "calendar") {
          response = await client.from("matches")
            .select("slug,status,scheduled_at,venue,sports(name)")
            .eq("is_public", true).eq("verification_status", "verified")
            .in("status", ["scheduled", "delayed"])
            .gte("scheduled_at", new Date().toISOString())
            .order("scheduled_at", { ascending: true }).limit(50);
        }

        if (!active) return;
        if (response?.error) throw response.error;
        setRows((response?.data ?? []) as unknown as Row[]);
      } catch {
        if (!active) return;
        setRows([]);
        setFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => { active = false; };
  }, [pageKey]);

  const config = configs[pageKey];
  const isCalendar = pageKey === "calendar";
  const isRanking = pageKey === "rankings";
  const isStory = pageKey === "articles" || pageKey === "news";
  const route = config?.route ?? (isCalendar ? "/matches/" : "/" + pageKey + "/");
  const cardsAreLinked = Boolean(config || isCalendar);

  return (
    <div className="standard-page">
      <div className="page-intro">
        <span className="eyebrow">SPORTMITR DIRECTORY</span>
        <h1>{detail.title}</h1>
        <p>{detail.description}</p>
      </div>

      {loading ? (
        <div className="content-card"><p className="search-hint">Loading verified information…</p></div>
      ) : failed ? (
        <div className="content-card"><EmptyState title="Could not load this section" body="The Sportmitr database did not return a result. Please try again later."/></div>
      ) : rows.length === 0 ? (
        <div className="content-card">
          <EmptyState body="No verified entries are available here yet. Sportmitr will publish records only after their source and verification status are recorded."/>
        </div>
      ) : (
        <div className="entity-grid">
          {rows.map((row, index) => {
            const title = isCalendar
              ? textValue(row.scheduled_at, language) || "Scheduled match"
              : titleFor(row, pageKey, language);
            const description = isCalendar
              ? [textValue(row.status, language), textValue(row.venue, language)].filter(Boolean).join(" · ")
              : descriptionFor(row, pageKey, language);
            const href = hrefFor(row, pageKey, route);
            const Icon = isCalendar ? CalendarDays : isStory ? FileText : isRanking ? Trophy : pageKey === "records" || pageKey === "achievements" ? Medal : Users;
            const key = textValue(row.id, language) || textValue(row.slug, language) || String(index);
            const cardContent = (
              <>
                <span className="entity-card-icon"><Icon size={18}/></span>
                <span className="entity-card-copy">
                  <strong>{title}</strong>
                  {description && <small>{description}</small>}
                  <em>{cardsAreLinked ? "View details" : "Verified source"}</em>
                </span>
              </>
            );
            return cardsAreLinked
              ? <Link className="entity-card" to={href} key={key}>{cardContent}</Link>
              : <article className="entity-card" key={key}>{cardContent}</article>;
          })}
        </div>
      )}
      <p className="directory-provenance"><ShieldCheck size={13}/> Public results follow Sportmitr verification and publishing rules.</p>
    </div>
  );
}
