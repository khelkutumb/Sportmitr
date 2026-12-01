import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Database, PlusCircle, ShieldCheck } from "lucide-react";
import { supabase } from "../lib/supabase";

type SportOption = { id: string; slug: string; name: Record<string, string> };
type SourceOption = { id: string; slug: string; display_name: string };
type TeamOption = { id: string; slug: string; name: Record<string, string>; sport_id: string };
type AthleteOption = { id: string; slug: string; full_name: string; sport_id: string };
type CompetitionOption = { id: string; slug: string; name: Record<string, string>; sport_id: string };

type DataKind = "source" | "athlete" | "team" | "competition" | "match" | "record";
const categories: { value: DataKind; label: string }[] = [
  { value: "source", label: "Data source" },
  { value: "athlete", label: "Athlete" },
  { value: "team", label: "Team" },
  { value: "competition", label: "Competition" },
  { value: "match", label: "Match fixture" },
  { value: "record", label: "Record" },
];

function slugify(value: string) {
  return value.toLowerCase().trim().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export default function AdminDataManager() {
  const client = supabase;
  const [kind, setKind] = useState<DataKind>("source");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [sports, setSports] = useState<SportOption[]>([]);
  const [sources, setSources] = useState<SourceOption[]>([]);
  const [teams, setTeams] = useState<TeamOption[]>([]);
  const [athletes, setAthletes] = useState<AthleteOption[]>([]);
  const [competitions, setCompetitions] = useState<CompetitionOption[]>([]);

  const [sportId, setSportId] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [slug, setSlug] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [nameHi, setNameHi] = useState("");
  const [shortName, setShortName] = useState("");
  const [countryCode, setCountryCode] = useState("IN");
  const [discipline, setDiscipline] = useState("");
  const [position, setPosition] = useState("");
  const [format, setFormat] = useState("league");
  const [governingBody, setGoverningBody] = useState("");
  const [sourceType, setSourceType] = useState("official");
  const [sourceUrl, setSourceUrl] = useState("");
  const [termsUrl, setTermsUrl] = useState("");
  const [sourceName, setSourceName] = useState("");
  const [sourceSlug, setSourceSlug] = useState("");
  const [licenseSummary, setLicenseSummary] = useState("");
  const [attribution, setAttribution] = useState("");
  const [publicSource, setPublicSource] = useState(false);

  const [matchCompetitionId, setMatchCompetitionId] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [venueName, setVenueName] = useState("");
  const [venueCity, setVenueCity] = useState("");
  const [participantType, setParticipantType] = useState<"team" | "athlete">("team");
  const [participantOne, setParticipantOne] = useState("");
  const [participantTwo, setParticipantTwo] = useState("");
  const [recordTitle, setRecordTitle] = useState("");
  const [recordKey, setRecordKey] = useState("");
  const [recordValue, setRecordValue] = useState("");
  const [recordScope, setRecordScope] = useState("national");
  const [recordHolderType, setRecordHolderType] = useState<"athlete" | "team">("athlete");
  const [recordHolderId, setRecordHolderId] = useState("");
  const [recordDate, setRecordDate] = useState("");

  async function refresh() {
    if (!client) return;
    const [sportRows, sourceRows, teamRows, athleteRows, competitionRows] = await Promise.all([
      client.from("sports").select("id,slug,name").eq("is_active", true).order("display_order"),
      client.from("data_sources").select("id,slug,display_name").eq("is_active", true).order("display_name"),
      client.from("teams").select("id,slug,name,sport_id").eq("is_active", true).eq("verification_status", "verified").order("slug").limit(500),
      client.from("athletes").select("id,slug,full_name,sport_id").eq("is_active", true).eq("verification_status", "verified").order("full_name").limit(500),
      client.from("competitions").select("id,slug,name,sport_id").eq("is_active", true).eq("verification_status", "verified").order("slug").limit(500),
    ]);
    setSports((sportRows.data ?? []) as unknown as SportOption[]);
    setSources((sourceRows.data ?? []) as unknown as SourceOption[]);
    setTeams((teamRows.data ?? []) as unknown as TeamOption[]);
    setAthletes((athleteRows.data ?? []) as unknown as AthleteOption[]);
    setCompetitions((competitionRows.data ?? []) as unknown as CompetitionOption[]);
    if (!sportId && sportRows.data?.[0]?.id) setSportId(sportRows.data[0].id);
  }

  useEffect(() => {
    if (!client) return;
    let active = true;
    void refresh().catch(() => { if (active) setNotice("Could not load the current sports data lists."); });
    return () => { active = false; };
  }, [client]);

  const filteredTeams = teams.filter((team) => team.sport_id === sportId);
  const filteredAthletes = athletes.filter((athlete) => athlete.sport_id === sportId);
  const filteredCompetitions = competitions.filter((competition) => competition.sport_id === sportId);
  const participantOptions = participantType === "team" ? filteredTeams : filteredAthletes;
  const recordOptions = recordHolderType === "team" ? filteredTeams : filteredAthletes;

  function resetEntityFields() {
    setSlug(""); setNameEn(""); setNameHi(""); setShortName("");
    setDiscipline(""); setPosition(""); setGoverningBody("");
    setMatchCompetitionId(""); setScheduledAt(""); setVenueName(""); setVenueCity("");
    setParticipantOne(""); setParticipantTwo("");
    setRecordTitle(""); setRecordKey(""); setRecordValue(""); setRecordHolderId(""); setRecordDate("");
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    setBusy(true);
    setNotice("");
    try {
      if (kind === "source") {
        const sourceSlugValue = slugify(sourceSlug || sourceName);
        const { error } = await client.from("data_sources").insert({
          slug: sourceSlugValue,
          display_name: sourceName.trim(),
          source_type: sourceType,
          public_url: sourceUrl.trim() || null,
          terms_url: termsUrl.trim() || null,
          licence_summary: licenseSummary.trim() || null,
          attribution_text: attribution.trim() || null,
          can_display_publicly: publicSource,
          is_active: true,
        });
        if (error) throw error;
        setSourceName(""); setSourceSlug(""); setSourceUrl(""); setTermsUrl(""); setLicenseSummary(""); setAttribution("");
        setNotice("Source registered. Check its usage terms before displaying provider data.");
      } else if (kind === "athlete") {
        const { error } = await client.from("athletes").insert({
          sport_id: sportId,
          slug: slugify(slug || nameEn),
          full_name: nameEn.trim(),
          display_name: { en: nameEn.trim(), hi: nameHi.trim() || nameEn.trim() },
          nationality_code: countryCode.trim().toUpperCase() || null,
          discipline: discipline.trim() || null,
          position: position.trim() || null,
          source_id: sourceId || null,
          is_active: true,
          verification_status: "pending",
        });
        if (error) throw error;
        resetEntityFields();
        setNotice("Athlete saved as pending verification. It will not appear publicly yet.");
      } else if (kind === "team") {
        const { error } = await client.from("teams").insert({
          sport_id: sportId,
          slug: slugify(slug || nameEn),
          name: { en: nameEn.trim(), hi: nameHi.trim() || nameEn.trim() },
          short_name: shortName.trim() || null,
          country_code: countryCode.trim().toUpperCase() || null,
          source_id: sourceId || null,
          is_active: true,
          verification_status: "pending",
        });
        if (error) throw error;
        resetEntityFields();
        setNotice("Team saved as pending verification. It will not appear publicly yet.");
      } else if (kind === "competition") {
        const { error } = await client.from("competitions").insert({
          sport_id: sportId,
          slug: slugify(slug || nameEn),
          name: { en: nameEn.trim(), hi: nameHi.trim() || nameEn.trim() },
          competition_format: format,
          governing_body: governingBody.trim() || null,
          country_code: countryCode.trim().toUpperCase() || null,
          source_id: sourceId || null,
          is_active: true,
          verification_status: "pending",
        });
        if (error) throw error;
        resetEntityFields();
        setNotice("Competition saved as pending verification. It will not appear publicly yet.");
      } else if (kind === "match") {
        if (!sportId || !participantOne || !participantTwo || participantOne === participantTwo) {
          throw new Error("Choose two different verified participants and a sport.");
        }
        const { data: match, error } = await client.from("matches").insert({
          sport_id: sportId,
          slug: slugify(slug || nameEn),
          competition_id: matchCompetitionId || null,
          scheduled_at: scheduledAt ? new Date(scheduledAt).toISOString() : null,
          status: "scheduled",
          venue: { name: venueName.trim(), city: venueCity.trim() },
          source_id: sourceId || null,
          is_public: false,
          verification_status: "pending",
        }).select("id").single();
        if (error) throw error;
        const participants = [participantOne, participantTwo].map((id, index) => ({
          match_id: match.id,
          participant_type: participantType,
          team_id: participantType === "team" ? id : null,
          athlete_id: participantType === "athlete" ? id : null,
          participant_order: index + 1,
        }));
        const { error: participantError } = await client.from("match_participants").insert(participants);
        if (participantError) throw participantError;
        resetEntityFields();
        setNotice("Fixture and participants saved as pending verification. It remains hidden from public match lists.");
      } else if (kind === "record") {
        if (!sourceId || !recordHolderId) throw new Error("A verified source and record holder are required.");
        const { error } = await client.from("records").insert({
          sport_id: sportId,
          record_scope: recordScope,
          record_key: slugify(recordKey || recordTitle),
          title: { en: recordTitle.trim(), hi: recordTitle.trim() },
          value: { display: recordValue.trim() },
          holder_type: recordHolderType,
          athlete_id: recordHolderType === "athlete" ? recordHolderId : null,
          team_id: recordHolderType === "team" ? recordHolderId : null,
          source_id: sourceId,
          achieved_on: recordDate || null,
          verification_status: "pending",
        });
        if (error) throw error;
        resetEntityFields();
        setNotice("Record submitted for verification. It will not appear publicly until approved.");
      }
      await refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save this record.");
    } finally {
      setBusy(false);
    }
  }

  if (!client) return null;

  return (
    <section className="content-card admin-section admin-data-manager">
      <div className="admin-section-title">
        <div><span className="eyebrow">SPORTS DATA DESK</span><h2>Register sports data</h2></div>
        <span><ShieldCheck size={13}/> Pending until verified</span>
      </div>
      <div className="admin-kind-tabs">
        {categories.map((category) => <button type="button" key={category.value} onClick={() => { setKind(category.value); setNotice(""); resetEntityFields(); }} className={kind === category.value ? "selected" : ""}>{category.label}</button>)}
      </div>
      {notice && <p className="admin-notice" role="status">{notice}</p>}
      <form onSubmit={save} className="admin-form">
        {kind === "source" && <>
          <div className="admin-grid-form">
            <label>Source name<input value={sourceName} onChange={(event) => setSourceName(event.target.value)} required/></label>
            <label>Source slug<input value={sourceSlug} onChange={(event) => setSourceSlug(slugify(event.target.value))} placeholder="generated-from-name"/></label>
            <label>Source type<select value={sourceType} onChange={(event) => setSourceType(event.target.value)}><option value="official">Official governing body</option><option value="licensed_provider">Licensed data provider</option><option value="editorial">Editorial source</option><option value="manual">Manual verification</option></select></label>
            <label>Public source URL<input type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://..."/></label>
            <label>Terms / licence URL<input type="url" value={termsUrl} onChange={(event) => setTermsUrl(event.target.value)} placeholder="https://..."/></label>
            <label>Licence summary<input value={licenseSummary} onChange={(event) => setLicenseSummary(event.target.value)}/></label>
          </div>
          <label>Required attribution text<input value={attribution} onChange={(event) => setAttribution(event.target.value)}/></label>
          <label className="admin-checkbox"><input type="checkbox" checked={publicSource} onChange={(event) => setPublicSource(event.target.checked)}/> Source attribution may be shown publicly</label>
        </>}

        {kind !== "source" && <>
          <div className="admin-grid-form">
            <label>Sport<select value={sportId} onChange={(event) => { setSportId(event.target.value); setParticipantOne(""); setParticipantTwo(""); setRecordHolderId(""); }} required>
              <option value="">Choose sport</option>{sports.map((sport) => <option value={sport.id} key={sport.id}>{sport.name?.en ?? sport.slug}</option>)}
            </select></label>
            <label>Source<select value={sourceId} onChange={(event) => setSourceId(event.target.value)}><option value="">Choose source (optional)</option>{sources.map((source) => <option value={source.id} key={source.id}>{source.display_name}</option>)}</select></label>
          </div>
          {(kind === "athlete" || kind === "team" || kind === "competition") && <>
            <div className="admin-grid-form">
              <label>{kind === "athlete" ? "Full name (English)" : "Name (English)"}<input value={nameEn} onChange={(event) => { setNameEn(event.target.value); if (!slug) setSlug(slugify(event.target.value)); }} required/></label>
              <label>Name (Hindi)<input value={nameHi} onChange={(event) => setNameHi(event.target.value)}/></label>
              <label>URL slug<input value={slug} onChange={(event) => setSlug(slugify(event.target.value))} required/></label>
              {kind !== "competition" && <label>{kind === "athlete" ? "Discipline / event" : "Short name"}<input value={kind === "athlete" ? discipline : shortName} onChange={(event) => kind === "athlete" ? setDiscipline(event.target.value) : setShortName(event.target.value)}/></label>}
              {kind === "athlete" && <label>Position / role<input value={position} onChange={(event) => setPosition(event.target.value)}/></label>}
              {kind === "competition" && <label>Format<select value={format} onChange={(event) => setFormat(event.target.value)}><option value="league">League</option><option value="knockout">Knockout</option><option value="group">Group stage</option><option value="individual">Individual event</option><option value="series">Series</option><option value="mixed">Mixed</option><option value="other">Other</option></select></label>}
              {kind === "competition" && <label>Governing body<input value={governingBody} onChange={(event) => setGoverningBody(event.target.value)}/></label>}
              <label>Country code<input maxLength={2} value={countryCode} onChange={(event) => setCountryCode(event.target.value.toUpperCase())}/></label>
            </div>
          </>}

          {kind === "match" && <>
            <div className="admin-grid-form">
              <label>Fixture slug<input value={slug} onChange={(event) => setSlug(slugify(event.target.value))} required/></label>
              <label>Participant format<select value={participantType} onChange={(event) => { setParticipantType(event.target.value as "team" | "athlete"); setParticipantOne(""); setParticipantTwo(""); }}><option value="team">Teams</option><option value="athlete">Individual athletes</option></select></label>
              <label>Competition<select value={matchCompetitionId} onChange={(event) => setMatchCompetitionId(event.target.value)}><option value="">No competition selected</option>{filteredCompetitions.map((item) => <option value={item.id} key={item.id}>{item.name?.en ?? item.slug}</option>)}</select></label>
              <label>Scheduled at<input type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)}/></label>
              <label>Venue<input value={venueName} onChange={(event) => setVenueName(event.target.value)}/></label>
              <label>City<input value={venueCity} onChange={(event) => setVenueCity(event.target.value)}/></label>
              <label>Participant 1<select value={participantOne} onChange={(event) => setParticipantOne(event.target.value)} required><option value="">Choose participant</option>{participantOptions.map((item) => <option value={item.id} key={item.id}>{participantType === "team" ? (item as TeamOption).name?.en ?? item.slug : (item as AthleteOption).full_name}</option>)}</select></label>
              <label>Participant 2<select value={participantTwo} onChange={(event) => setParticipantTwo(event.target.value)} required><option value="">Choose participant</option>{participantOptions.map((item) => <option value={item.id} key={item.id}>{participantType === "team" ? (item as TeamOption).name?.en ?? item.slug : (item as AthleteOption).full_name}</option>)}</select></label>
            </div>
          </>}

          {kind === "record" && <>
            <div className="admin-grid-form">
              <label>Record title<input value={recordTitle} onChange={(event) => { setRecordTitle(event.target.value); if (!recordKey) setRecordKey(slugify(event.target.value)); }} required/></label>
              <label>Record key<input value={recordKey} onChange={(event) => setRecordKey(slugify(event.target.value))} required/></label>
              <label>Record value<input value={recordValue} onChange={(event) => setRecordValue(event.target.value)} required/></label>
              <label>Scope<select value={recordScope} onChange={(event) => setRecordScope(event.target.value)}><option value="world">World</option><option value="national">National</option><option value="continental">Continental</option><option value="competition">Competition</option><option value="team">Team</option><option value="individual">Individual</option><option value="other">Other</option></select></label>
              <label>Holder type<select value={recordHolderType} onChange={(event) => { setRecordHolderType(event.target.value as "athlete" | "team"); setRecordHolderId(""); }}><option value="athlete">Athlete</option><option value="team">Team</option></select></label>
              <label>Record holder<select value={recordHolderId} onChange={(event) => setRecordHolderId(event.target.value)} required><option value="">Choose verified holder</option>{recordOptions.map((item) => <option value={item.id} key={item.id}>{recordHolderType === "team" ? (item as TeamOption).name?.en ?? item.slug : (item as AthleteOption).full_name}</option>)}</select></label>
              <label>Achieved on<input type="date" value={recordDate} onChange={(event) => setRecordDate(event.target.value)}/></label>
            </div>
          </>}
        </>}
        <button className="admin-primary-button" disabled={busy || (kind !== "source" && !sportId && kind !== "source")}>
          <PlusCircle size={14}/>{busy ? "Saving…" : "Save as pending verification"}
        </button>
      </form>
      <p className="admin-security-note"><Database size={13}/> Data is not shown publicly until it passes the verification rules in Supabase.</p>
    </section>
  );
}
