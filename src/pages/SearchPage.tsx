import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { pageDetails } from "../data/pages";
import { useSports } from "../hooks/useSports";
import { supabase } from "../lib/supabase";

type SearchItem = {
  label: string;
  href: string;
  type: "Sport" | "Athlete" | "Team" | "Tournament" | "Article" | "Match" | "Section";
};

const sections: SearchItem[] = Object.entries(pageDetails).map(([key, value]) => ({
  label: value.title,
  href: key === "sports" ? "/sports" : "/" + key,
  type: "Section",
}));

type AthleteRow = { slug: string; full_name: string };
type TeamRow = { slug: string; short_name: string | null; name: Record<string, string> };
type CompetitionRow = { slug: string; name: Record<string, string> };
type ArticleRow = { slug: string; title: string };
type MatchSearchRow = { slug: string; round_name: string | null; status: string };

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [databaseResults, setDatabaseResults] = useState<SearchItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { t, i18n } = useTranslation();
  const { sports } = useSports();
  const hindi = i18n.resolvedLanguage?.startsWith("hi");

  useEffect(() => {
    const safeQuery = query.trim().replace(/[^\p{L}\p{N} -]/gu, "").trim();
    const client = supabase;
    if (!client || safeQuery.length < 2) {
      setDatabaseResults([]);
      setSearching(false);
      setSearchFailed(false);
      return;
    }

    let active = true;
    const timer = window.setTimeout(() => {
      const pattern = "%" + safeQuery + "%";
      setSearching(true);
      setSearchFailed(false);
      void Promise.all([
        client.from("athletes").select("slug,full_name")
          .eq("is_active", true).eq("verification_status", "verified")
          .ilike("full_name", pattern).limit(5),
        client.from("teams").select("slug,short_name,name")
          .eq("is_active", true).eq("verification_status", "verified")
          .or("slug.ilike." + pattern + ",short_name.ilike." + pattern).limit(5),
        client.from("competitions").select("slug,name")
          .eq("is_active", true).eq("verification_status", "verified")
          .ilike("name->>en", pattern).limit(5),
        client.from("articles").select("slug,title")
          .eq("status", "published").lte("published_at", new Date().toISOString())
          .ilike("title", pattern).limit(5),
        client.from("matches").select("slug,round_name,status")
          .eq("is_public", true).eq("verification_status", "verified")
          .or("slug.ilike." + pattern + ",round_name.ilike." + pattern).limit(5),
      ]).then(([athletes, teams, competitions, articles, matches]) => {
        if (!active) return;
        if ([athletes, teams, competitions, articles, matches].some((result) => result.error)) {
          throw new Error("Search request failed");
        }
        const found: SearchItem[] = [];
        for (const row of (athletes.data ?? []) as AthleteRow[]) {
          found.push({ label: row.full_name, href: "/athletes/" + row.slug, type: "Athlete" });
        }
        for (const row of (teams.data ?? []) as TeamRow[]) {
          found.push({ label: row.name?.[hindi ? "hi" : "en"] ?? row.short_name ?? row.slug, href: "/teams/" + row.slug, type: "Team" });
        }
        for (const row of (competitions.data ?? []) as CompetitionRow[]) {
          found.push({ label: row.name?.[hindi ? "hi" : "en"] ?? row.slug, href: "/tournaments/" + row.slug, type: "Tournament" });
        }
        for (const row of (articles.data ?? []) as ArticleRow[]) {
          found.push({ label: row.title, href: "/articles/" + row.slug, type: "Article" });
        }
        for (const row of (matches.data ?? []) as MatchSearchRow[]) {
          found.push({
            label: row.round_name ? row.round_name + " · " + row.status.replaceAll("_", " ") : "Match · " + row.slug,
            href: "/matches/" + row.slug,
            type: "Match"
          });
        }
        setDatabaseResults(found);
        setSearchFailed(false);
      }).catch(() => {
        if (active) { setDatabaseResults([]); setSearchFailed(true); }
      }).finally(() => {
        if (active) setSearching(false);
      });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, hindi, attempt]);

  const results = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    if (!q) return [];
    const sportResults = sports
      .filter((sport) => [sport.name, sport.hindiName, sport.slug].some((value) => value.toLocaleLowerCase().includes(q)))
      .map((sport) => ({
        label: hindi ? sport.hindiName : sport.name,
        href: "/sports/" + sport.slug,
        type: "Sport" as const,
      }));
    const sectionResults = sections.filter((item) => item.label.toLocaleLowerCase().includes(q));
    return [...sportResults, ...sectionResults, ...databaseResults]
      .filter((item, index, all) => all.findIndex((candidate) => candidate.href === item.href) === index)
      .slice(0, 20);
  }, [query, hindi, sports, databaseResults]);

  return (
    <div className="standard-page search-page">
      <div className="page-intro">
        <span className="eyebrow">DISCOVER</span>
        <h1>{t("search.title")}</h1>
        <p>Search verified sports, athletes, teams, tournaments, matches and published stories.</p>
      </div>
      <div className="search-input-wrap" role="search">
        <Search size={21} aria-hidden="true" />
        <input
          autoFocus
          aria-label={t("search.placeholder")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("search.placeholder")}
        />
        {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search">×</button>}
      </div>
      <div className="search-results" aria-live="polite">
        {!query.trim() ? <p className="search-hint">{t("search.empty")}</p>
          : query.trim().length < 2 ? <p className="search-hint">Enter at least two characters.</p>
          : searching && results.length === 0 ? <p className="search-hint">Searching verified records…</p>
          : searchFailed ? <div className="search-error" role="alert"><p>Search is temporarily unavailable. Check your connection and try again.</p><button type="button" className="retry-button" onClick={() => setAttempt(value => value + 1)}>Retry search</button></div>
          : results.length === 0 ? <p className="search-hint">{t("search.noResults")}</p>
          : results.map((item) => (
            <Link className="search-result" to={item.href} key={item.href}>
              <span><strong>{item.label}</strong><small>{item.type}</small></span>
              <ArrowUpRight size={18} />
            </Link>
          ))}
      </div>
      <p className="search-note">Search results respect the same verification, publishing and row-level security rules as the public directories.</p>
    </div>
  );
}
