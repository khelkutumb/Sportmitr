import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Users, UserPlus } from "lucide-react";
import { supabase } from "../lib/supabase";

type SportRow = { id: string; name: Record<string, string> };
type AthleteRow = { id: string; full_name: string; sport_id: string };
type TeamRow = { id: string; slug: string; name: Record<string, string>; sport_id: string };
type CompetitionRow = { id: string; slug: string; name: Record<string, string>; sport_id: string };
type EntryKind = "membership" | "competition";

export default function AdminRelationshipManager() {
  const client = supabase;
  const [kind, setKind] = useState<EntryKind>("membership");
  const [sports, setSports] = useState<SportRow[]>([]);
  const [athletes, setAthletes] = useState<AthleteRow[]>([]);
  const [teams, setTeams] = useState<TeamRow[]>([]);
  const [competitions, setCompetitions] = useState<CompetitionRow[]>([]);
  const [sportId, setSportId] = useState("");
  const [athleteId, setAthleteId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [competitionId, setCompetitionId] = useState("");
  const [entryType, setEntryType] = useState<"team" | "athlete">("team");
  const [role, setRole] = useState("");
  const [shirtNumber, setShirtNumber] = useState("");
  const [groupName, setGroupName] = useState("");
  const [seedNumber, setSeedNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    if (!client) return;
    const [sportRows, athleteRows, teamRows, competitionRows] = await Promise.all([
      client.from("sports").select("id,name").eq("is_active", true).order("display_order"),
      client.from("athletes").select("id,full_name,sport_id").eq("is_active", true).eq("verification_status", "verified").order("full_name").limit(1000),
      client.from("teams").select("id,slug,name,sport_id").eq("is_active", true).eq("verification_status", "verified").order("slug").limit(1000),
      client.from("competitions").select("id,slug,name,sport_id").eq("is_active", true).eq("verification_status", "verified").order("slug").limit(1000),
    ]);
    setSports((sportRows.data ?? []) as unknown as SportRow[]);
    setAthletes((athleteRows.data ?? []) as AthleteRow[]);
    setTeams((teamRows.data ?? []) as unknown as TeamRow[]);
    setCompetitions((competitionRows.data ?? []) as unknown as CompetitionRow[]);
    if (!sportId && sportRows.data?.[0]?.id) setSportId(sportRows.data[0].id);
  }, [client, sportId]);

  useEffect(() => {
    void refresh().catch(() => setNotice("Could not load verified roster and competition options."));
  }, [refresh]);

  const optionsAthletes = athletes.filter((item) => item.sport_id === sportId);
  const optionsTeams = teams.filter((item) => item.sport_id === sportId);
  const optionsCompetitions = competitions.filter((item) => item.sport_id === sportId);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    setBusy(true);
    setNotice("");
    try {
      if (kind === "membership") {
        if (!athleteId || !teamId) throw new Error("Choose both an athlete and a team.");
        const { error } = await client.from("team_memberships").insert({
          athlete_id: athleteId,
          team_id: teamId,
          membership_role: role.trim() || null,
          shirt_number: shirtNumber.trim() || null,
          is_current: true,
          verification_status: "pending",
        });
        if (error) throw error;
        setAthleteId(""); setTeamId(""); setRole(""); setShirtNumber("");
        setNotice("Roster entry saved for verification.");
      } else {
        if (!competitionId) throw new Error("Choose a competition.");
        const { error } = await client.from("competition_participants").insert({
          competition_id: competitionId,
          participant_type: entryType,
          team_id: entryType === "team" ? teamId : null,
          athlete_id: entryType === "athlete" ? athleteId : null,
          group_name: groupName.trim() || null,
          seed_number: seedNumber ? Number(seedNumber) : null,
          verification_status: "pending",
        });
        if (error) throw error;
        setAthleteId(""); setTeamId(""); setGroupName(""); setSeedNumber("");
        setNotice("Competition entry saved for verification.");
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save this relationship.");
    } finally {
      setBusy(false);
    }
  }

  if (!client) return null;

  return (
    <section className="content-card admin-section">
      <div className="admin-section-title">
        <div><span className="eyebrow">ROSTERS & ENTRIES</span><h2>Manage relationships</h2></div>
        <span><Users size={13}/> Verified entities only</span>
      </div>
      <div className="admin-kind-tabs">
        <button type="button" className={kind === "membership" ? "selected" : ""} onClick={() => { setKind("membership"); setNotice(""); }}>Team roster</button>
        <button type="button" className={kind === "competition" ? "selected" : ""} onClick={() => { setKind("competition"); setNotice(""); }}>Competition entry</button>
      </div>
      {notice && <p className="admin-notice" role="status">{notice}</p>}
      <form className="admin-form" onSubmit={save}>
        <label>Sport<select required value={sportId} onChange={(event) => { setSportId(event.target.value); setAthleteId(""); setTeamId(""); setCompetitionId(""); }}>
          <option value="">Choose sport</option>{sports.map((item) => <option key={item.id} value={item.id}>{item.name.en ?? item.name.hi ?? item.id}</option>)}
        </select></label>
        {kind === "competition" && <label>Competition<select required value={competitionId} onChange={(event) => setCompetitionId(event.target.value)}>
          <option value="">Choose competition</option>{optionsCompetitions.map((item) => <option key={item.id} value={item.id}>{item.name.en ?? item.slug}</option>)}
        </select></label>}
        {kind === "membership" ? (
          <>
            <label>Athlete<select required value={athleteId} onChange={(event) => setAthleteId(event.target.value)}><option value="">Choose athlete</option>{optionsAthletes.map((item) => <option key={item.id} value={item.id}>{item.full_name}</option>)}</select></label>
            <label>Team<select required value={teamId} onChange={(event) => setTeamId(event.target.value)}><option value="">Choose team</option>{optionsTeams.map((item) => <option key={item.id} value={item.id}>{item.name.en ?? item.slug}</option>)}</select></label>
            <div className="admin-grid-form">
              <label>Team role<input value={role} onChange={(event) => setRole(event.target.value)} placeholder="Captain, defender, coach…"/></label>
              <label>Shirt / squad number<input value={shirtNumber} onChange={(event) => setShirtNumber(event.target.value)}/></label>
            </div>
          </>
        ) : (
          <>
            <label>Entry type<select value={entryType} onChange={(event) => { setEntryType(event.target.value as "team" | "athlete"); setTeamId(""); setAthleteId(""); }}>
              <option value="team">Team entry</option><option value="athlete">Individual athlete entry</option>
            </select></label>
            {entryType === "team" ? (
              <label>Team<select value={teamId} onChange={(event) => setTeamId(event.target.value)}><option value="">Choose team</option>{optionsTeams.map((item) => <option key={item.id} value={item.id}>{item.name.en ?? item.slug}</option>)}</select></label>
            ) : (
              <label>Athlete<select value={athleteId} onChange={(event) => setAthleteId(event.target.value)}><option value="">Choose athlete</option>{optionsAthletes.map((item) => <option key={item.id} value={item.id}>{item.full_name}</option>)}</select></label>
            )}
            <div className="admin-grid-form">
              <label>Group (optional)<input value={groupName} onChange={(event) => setGroupName(event.target.value)}/></label>
              <label>Seed (optional)<input type="number" min="1" value={seedNumber} onChange={(event) => setSeedNumber(event.target.value)}/></label>
            </div>
          </>
        )}
        <button className="admin-primary-button" disabled={busy || !sportId}><UserPlus size={14}/>{busy ? "Saving…" : "Save for verification"}</button>
      </form>
      <p className="admin-security-note">All roster and participant relationships stay hidden until verified by an administrator.</p>
    </section>
  );
}
