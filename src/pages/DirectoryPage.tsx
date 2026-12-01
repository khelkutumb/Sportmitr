import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import MatchListPage from "./MatchListPage";
import DataDirectoryPage from "./DataDirectoryPage";
import { pageDetails, type PageKey } from "../data/pages";
import { useSports } from "../hooks/useSports";

export default function DirectoryPage({ pageKey }: { pageKey: PageKey }) {
  const { i18n } = useTranslation();
  const { sports } = useSports();
  const detail = pageDetails[pageKey];
  const hindi = i18n.resolvedLanguage?.startsWith("hi");

  if (pageKey === "live" || pageKey === "upcoming" || pageKey === "results") {
    return <MatchListPage mode={pageKey} />;
  }

  if (pageKey === "athletes" || pageKey === "teams" || pageKey === "tournaments" ||
      pageKey === "records" || pageKey === "rankings" || pageKey === "news" ||
      pageKey === "articles" || pageKey === "calendar" || pageKey === "achievements") {
    return <DataDirectoryPage pageKey={pageKey} />;
  }

  if (pageKey === "compare") {
    return (
      <div className="standard-page">
        <div className="page-intro">
          <span className="eyebrow">SPORTMITR</span>
          <h1>{detail.title}</h1>
          <p>{detail.description}</p>
        </div>
        <div className="content-card directory-card">
          <EmptyState
            title="Verified profiles are required"
            body="Comparison will be available when Sportmitr has two or more verified public profiles with comparable, source-backed statistics. No sample figures are shown."
          />
        </div>
      </div>
    );
  }

  if (pageKey === "sports") {
    return (
      <div className="standard-page">
        <div className="page-intro">
          <span className="eyebrow">DISCOVER</span>
          <h1>{hindi ? "सभी खेल" : detail.title}</h1>
          <p>{hindi ? "भारतीय पसंदीदा खेलों से लेकर दुनिया भर के खेलों तक, अपनी रुचि खोजें।" : detail.description}</p>
        </div>
        <div className="sports-grid directory-sports">
          {sports.map((sport, index) => {
            const hasRegisteredDataset = sport.slug === "football" || sport.slug === "motorsport";
            const coverageLabel = hasRegisteredDataset ? "Dataset awaiting verification" : "Directory only";
            return (
              <Link to={"/sports/" + sport.slug} className="sport-card" key={sport.slug}>
                <span className={"sport-symbol sport-symbol-" + (index % 4)}>{sport.name.slice(0, 1)}</span>
                <span className="sport-card-text">
                  <strong>{hindi ? sport.hindiName : sport.name}</strong>
                  <small>{sport.category === "team" ? "Team sport" : sport.category === "mixed" ? "Mixed format" : "Individual sport"}</small>
                  <span className={"sport-coverage" + (hasRegisteredDataset ? " pending" : "")}>{coverageLabel}</span>
                </span>
                <span className="sport-arrow" aria-hidden="true">→</span>
              </Link>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="standard-page">
      <div className="page-intro"><span className="eyebrow">SPORTMITR</span><h1>{detail.title}</h1><p>{detail.description}</p></div>
      <div className="content-card directory-card"><EmptyState /></div>
    </div>
  );
}
