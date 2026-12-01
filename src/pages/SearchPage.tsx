import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { sports as fallbackSports } from "../data/sports";
import { pageDetails } from "../data/pages";
import { useSports } from "../hooks/useSports";
import { supabase } from "../lib/supabase";

type SearchItem = {
  label: string;
  href: string;
  type: "Sport" | "Athlete" | "Team" | "Tournament" | "Article" | "Section";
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

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [databaseResults, setDatabaseResults] = useState<SearchItem[]>([]);
  const [searching, setSearching] = useState(false);
  const { t, i18n } = useTranslation();
  const { sports } = useSports();
  const hindi = i18n.resolvedLanguage?.startsWith("hi");

  useEffect(() => {
    const safeQuery = query.trim().replace(/[^\p{L}\p{N} -]/gu, "").trim();
    if (!supabase || safeQuery.length < 2) {
      setDatabaseResults([]);
      setSearching(false);
      return;
    }

    let active = true;
    const timer = window.setTimeout(() => {
      const pattern = "%" + safeQuery + "%";
      setSearching(true);
      void Promise.all([
        supabase.from("athletes").select("slug,full_name")
          .eq("is_active", true).eq("verification_status", "verified")
          .ilike("full_name", pattern).limit(5),
        supabase.from("teams").select("slug,short_name,name")
          .eq("is_active", true).eq("verification_status", "verified")
          .or("slug.ilike." + pattern + ",short_name.ilike." + pattern).limit(5),
        supabase.from("competitions").select("slug,name")
          .eq("is_active", true).eq("verification_status", "verified")
          .ilike("name->>en", pattern).limit(5),
        supabase.from("articles").select("slug,title")
          .eq("status", "published").ilike("title", pattern).limit(5),
      ]).then(([athletes, teams, competitions, articles]) => {
        if (!active) return;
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
        setDatabaseResults(found);
      }).catch(() => {
        if (active) setDatabaseResults([]);
      }).finally(() => {
        if (active) setSearching(false);
      });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, hindi]);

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
        <p>Search verified sports, athletes, teams, tournaments and published stories.</p>
      </div>
      <label className="search-input-wrap">
        <Search size={21} />
        <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("search.placeholder")} />
        {query && <button onClick={() => setQuery("")} aria-label="Clear search">×</button>}
      </label>
      <div className="search-results" aria-live="polite">
        {!query.trim() ? <p className="search-hint">{t("search.empty")}</p>
          : query.trim().length < 2 ? <p className="search-hint">Enter at least two characters.</p>
          : searching && results.length === 0 ? <p className="search-hint">Searching verified records…</p>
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
