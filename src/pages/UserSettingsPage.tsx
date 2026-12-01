import { useCallback, useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Bell, Camera, Check, Heart, LogOut, Mail, ShieldCheck, Star, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import { uploadSportmitrImage } from "../lib/media";

type FavouriteType = "sport" | "athlete" | "team" | "competition" | "article";
type FavouriteRow = { id: string; entity_id: string; entity_type: FavouriteType };
type FavouriteOption = { id: string; entity_id: string; entity_type: FavouriteType; label: string; href: string };
function localizedValue(value: unknown, language: string): string {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  const record = value as Record<string, unknown>;
  for (const candidate of [record[language], record.en, record.title, record.name, record.display]) {
    if (typeof candidate === "string") return candidate;
  }
  return "";
}

type NotificationSettings = {
  match_reminders: boolean;
  record_alerts: boolean;
  editorial_updates: boolean;
};

const defaultNotifications: NotificationSettings = {
  match_reminders: true,
  record_alerts: true,
  editorial_updates: false,
};

export default function UserSettingsPage({ mode }: { mode: "account" | "favourites" | "notifications" }) {
  const client = supabase;
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage?.startsWith("hi") ? "hi" : "en";
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(Boolean(client));
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [preferredLanguage, setPreferredLanguage] = useState<"en" | "hi">(language);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [favouriteOptions, setFavouriteOptions] = useState<FavouriteOption[]>([]);
  const [favourites, setFavourites] = useState<FavouriteRow[]>([]);
  const [notifications, setNotifications] = useState<NotificationSettings>(defaultNotifications);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!client) {
      setChecking(false);
      return;
    }
    let active = true;
    void client.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session);
        setAvatarUrl(String(data.session?.user.user_metadata?.avatar_url ?? ""));
        setChecking(false);
      }
    });
    const { data: listener } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAvatarUrl(String(nextSession?.user.user_metadata?.avatar_url ?? ""));
      setChecking(false);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [client]);

  const loadPrivateData = useCallback(async () => {
    if (!client || !session?.user.id) return;
    if (mode === "account") {
      const { data, error } = await client.from("user_profiles")
        .select("display_name,preferred_language")
        .eq("user_id", session.user.id)
        .maybeSingle();
      if (error) throw error;
      setDisplayName(data?.display_name ?? String(session.user.user_metadata?.display_name ?? ""));
      setPreferredLanguage(data?.preferred_language === "hi" ? "hi" : "en");
    } else if (mode === "favourites") {
      const [sportRows, athleteRows, teamRows, competitionRows, articleRows, favouriteRows] = await Promise.all([
        client.from("sports").select("id,slug,name").eq("is_active", true).order("display_order"),
        client.from("athletes").select("id,slug,full_name,display_name").eq("is_active", true).eq("verification_status", "verified").order("full_name").limit(50),
        client.from("teams").select("id,slug,short_name,name").eq("is_active", true).eq("verification_status", "verified").order("slug").limit(50),
        client.from("competitions").select("id,slug,name").eq("is_active", true).eq("verification_status", "verified").order("slug").limit(50),
        client.from("articles").select("id,slug,title").eq("status", "published").lte("published_at", new Date().toISOString()).order("published_at", { ascending: false }).limit(50),
        client.from("user_favourites").select("id,entity_id,entity_type").eq("user_id", session.user.id),
      ]);
      const failure = [sportRows, athleteRows, teamRows, competitionRows, articleRows, favouriteRows].find((result) => result.error)?.error;
      if (failure) throw failure;
      const options: FavouriteOption[] = [
        ...((sportRows.data ?? []) as Array<{id:string;slug:string;name:unknown}>).map((row) => ({
          id: row.id, entity_id: row.id, entity_type: "sport" as const,
          label: localizedValue(row.name, language) || row.slug, href: "/sports/" + row.slug
        })),
        ...((athleteRows.data ?? []) as Array<{id:string;slug:string;full_name:string;display_name:unknown}>).map((row) => ({
          id: row.id, entity_id: row.id, entity_type: "athlete" as const,
          label: localizedValue(row.display_name, language) || row.full_name, href: "/athletes/" + row.slug
        })),
        ...((teamRows.data ?? []) as Array<{id:string;slug:string;short_name:string|null;name:unknown}>).map((row) => ({
          id: row.id, entity_id: row.id, entity_type: "team" as const,
          label: localizedValue(row.name, language) || row.short_name || row.slug, href: "/teams/" + row.slug
        })),
        ...((competitionRows.data ?? []) as Array<{id:string;slug:string;name:unknown}>).map((row) => ({
          id: row.id, entity_id: row.id, entity_type: "competition" as const,
          label: localizedValue(row.name, language) || row.slug, href: "/tournaments/" + row.slug
        })),
        ...((articleRows.data ?? []) as Array<{id:string;slug:string;title:string}>).map((row) => ({
          id: row.id, entity_id: row.id, entity_type: "article" as const,
          label: row.title, href: "/articles/" + row.slug
        }))
      ];
      setFavouriteOptions(options);
      setFavourites((favouriteRows.data ?? []) as unknown as FavouriteRow[]);
    } else if (mode === "notifications") {
      const { data, error } = await client.from("user_preferences")
        .select("notification_settings")
        .eq("user_id", session.user.id)
        .maybeSingle();
      if (error) throw error;
      if (data?.notification_settings && typeof data.notification_settings === "object") {
        setNotifications({ ...defaultNotifications, ...data.notification_settings as Partial<NotificationSettings> });
      }
    }
  }, [client, session?.user.id, mode, language]);

  useEffect(() => {
    void loadPrivateData().catch((error: unknown) => {
      setMessage(error instanceof Error ? error.message : "Could not load your settings.");
    });
  }, [loadPrivateData]);

  async function sendMagicLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    setSending(true);
    setMessage("");
    const { error } = await client.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin + window.location.pathname },
    });
    setSending(false);
    setMessage(error ? error.message : "Check your inbox for the secure Sportmitr sign-in link.");
  }

  async function uploadAvatar(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!client || !session || !file || uploadingAvatar) return;
    setUploadingAvatar(true);
    setMessage("");
    try {
      const uploaded = await uploadSportmitrImage(file, "avatars");
      const { error } = await client.auth.updateUser({ data: { avatar_url: uploaded.url } });
      if (error) throw error;
      setAvatarUrl(uploaded.url);
      setMessage("Your profile photo has been updated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update your profile photo. Please try again.");
    } finally {
      setUploadingAvatar(false);
      input.value = "";
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || !session) return;
    setSaving(true);
    setMessage("");
    const { error } = await client.from("user_profiles").upsert({
      user_id: session.user.id,
      display_name: displayName.trim() || null,
      preferred_language: preferredLanguage,
    }, { onConflict: "user_id" });
    setSaving(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    await i18n.changeLanguage(preferredLanguage);
    setMessage("Your profile has been saved.");
  }

  async function toggleFavourite(option: FavouriteOption) {
    if (!client || !session) return;
    setSaving(true);
    setMessage("");
    const current = favourites.find((item) =>
      item.entity_type === option.entity_type && item.entity_id === option.entity_id
    );
    try {
      if (current) {
        const { error } = await client.from("user_favourites")
          .delete().eq("id", current.id).eq("user_id", session.user.id);
        if (error) throw error;
        setFavourites((items) => items.filter((item) => item.id !== current.id));
      } else {
        const { data, error } = await client.from("user_favourites")
          .insert({ user_id: session.user.id, entity_type: option.entity_type, entity_id: option.entity_id })
          .select("id,entity_id,entity_type").single();
        if (error) throw error;
        if (data) setFavourites((items) => [...items, data as FavouriteRow]);
      }
    } catch {
      setMessage("Could not update this favourite. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function saveNotifications(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || !session) return;
    setSaving(true);
    setMessage("");
    const { error } = await client.from("user_preferences").upsert({
      user_id: session.user.id,
      notification_settings: notifications,
    }, { onConflict: "user_id" });
    setSaving(false);
    setMessage(error ? error.message : "Your notification preferences have been saved.");
  }

  async function signOut() {
    if (!client) return;
    const { error } = await client.auth.signOut();
    setMessage(error ? error.message : "You have signed out.");
  }

  const pageTitle = mode === "account" ? "Your Sportmitr account" : mode === "favourites" ? "Your favourites" : "Notification preferences";

  if (!client) {
    return <div className="standard-page"><div className="content-card"><h1>{pageTitle}</h1><p className="search-hint">The Sportmitr backend is not configured on this deployment.</p></div></div>;
  }
  if (checking) return <div className="standard-page"><div className="content-card"><p className="search-hint">Checking your account…</p></div></div>;

  if (!session) {
    return (
      <div className="standard-page user-settings-page">
        <div className="page-intro"><span className="eyebrow">SPORTMITR ACCOUNT</span><h1>Sign in to personalise Sportmitr</h1><p>Use a secure email link to save favourite sports and keep your notification preferences.</p></div>
        <section className="content-card user-login-card">
          <div className="admin-login-icon"><Mail size={23}/></div>
          <h2>Email sign-in link</h2>
          <p>We will email you a one-time link. No password is needed.</p>
          <form onSubmit={sendMagicLink} className="admin-form">
            <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com"/></label>
            <button className="admin-primary-button" disabled={sending}>{sending ? "Sending…" : "Send secure sign-in link"}</button>
          </form>
          {message && <p className="admin-notice" role="status">{message}</p>}
          <small className="admin-security-note"><ShieldCheck size={13}/> Your saved preferences are private to your account.</small>
          <div className="auth-route-links"><Link to="/login">Sign in with a password</Link><Link to="/signup">Create a new account</Link></div>
        </section>
      </div>
    );
  }

  return (
    <div className="standard-page user-settings-page">
      <div className="admin-page-heading">
        <div><span className="eyebrow">SPORTMITR ACCOUNT</span><h1>{pageTitle}</h1><p>Signed in as {session.user.email}</p></div>
        <button className="admin-secondary-button" onClick={() => void signOut()}><LogOut size={14}/> Sign out</button>
      </div>

      {message && <p className="admin-notice" role="status">{message}</p>}

      {mode === "account" && (
        <>
        <form className="content-card admin-form user-profile-form" onSubmit={saveProfile}>
          <div className="section-heading"><div><span className="eyebrow">YOUR PROFILE</span><h2>Profile details</h2></div></div>
          <div className="profile-avatar-editor">
            <div className="profile-avatar-preview">
              {avatarUrl ? <img src={avatarUrl} alt="Your profile"/> : <UserRound size={34} aria-hidden="true"/>}
            </div>
            <div className="profile-avatar-copy">
              <strong>Profile photo</strong>
              <span>JPEG, PNG, WebP or AVIF · up to 8 MiB</span>
              <span className="profile-avatar-privacy">Public image URL: anyone with the link can view this photo.</span>
              <label className="profile-avatar-button" htmlFor="profile-avatar-input">
                <Camera size={16}/> {uploadingAvatar ? "Uploading…" : "Choose photo"}
              </label>
              <input id="profile-avatar-input" className="profile-avatar-input" type="file" accept="image/jpeg,image/png,image/webp,image/avif" aria-label="Choose a profile photo" onChange={(event) => void uploadAvatar(event)} disabled={uploadingAvatar}/>
            </div>
          </div>
          <label>Display name<input type="text" maxLength={60} value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="How should we address you?"/></label>
          <label>Preferred language<select value={preferredLanguage} onChange={(event) => setPreferredLanguage(event.target.value === "hi" ? "hi" : "en")}><option value="en">English</option><option value="hi">हिन्दी</option></select></label>
          <button className="admin-primary-button" disabled={saving}>{saving ? "Saving…" : "Save profile"}</button>
        </form>
        <div className="user-settings-grid">
          <Link className="user-setting-link" to="/favourites"><Heart size={20}/><span><strong>Favourites</strong><small>Follow sports, athletes, teams, competitions and stories.</small></span></Link>
          <Link className="user-setting-link" to="/notifications"><Bell size={20}/><span><strong>Notification preferences</strong><small>Choose the alerts that matter to you.</small></span></Link>
        </div>
        </>
      )}

      {mode === "favourites" && (
        <section className="content-card user-favourites">
          <div className="section-heading">
            <div><span className="eyebrow">YOUR INTERESTS</span><h2>Choose what to follow</h2></div>
            <span className="favourite-count">{favourites.length} saved</span>
          </div>
          {([
            ["sport", "Sports"],
            ["team", "Teams"],
            ["athlete", "Athletes"],
            ["competition", "Competitions"],
            ["article", "Stories"]
          ] as const).map(([kind, title]) => {
            const options = favouriteOptions.filter((option) => option.entity_type === kind);
            return (
              <section className="favourite-group" key={kind}>
                <h3>{title}</h3>
                {options.length === 0 ? (
                  <p className="search-hint">No verified public {title.toLowerCase()} are available to follow yet.</p>
                ) : (
                  <div className="sports-grid">
                    {options.map((option) => {
                      const active = favourites.some((item) =>
                        item.entity_type === option.entity_type && item.entity_id === option.entity_id
                      );
                      return (
                        <button key={option.id} type="button"
                          className={"favourite-sport-button" + (active ? " selected" : "")}
                          onClick={() => void toggleFavourite(option)} disabled={saving}>
                          <span><Star size={16} fill={active ? "currentColor" : "none"}/><strong>{option.label}</strong></span>
                          {active && <Check size={16}/>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
          <p className="admin-security-note">Only public, verified records are available to follow. Your saved choices are private to your account.</p>
        </section>
      )}

      {mode === "notifications" && (
        <form className="content-card notification-settings" onSubmit={saveNotifications}>
          <div className="section-heading"><div><span className="eyebrow">YOUR ALERTS</span><h2>Choose what Sportmitr can notify you about</h2></div></div>
          <label className="notification-option"><span><strong>Match reminders</strong><small>Reminders for matches and competitions you follow.</small></span><input type="checkbox" checked={notifications.match_reminders} onChange={(event) => setNotifications((value) => ({ ...value, match_reminders: event.target.checked }))}/></label>
          <label className="notification-option"><span><strong>Record alerts</strong><small>Updates when verified sporting records are added.</small></span><input type="checkbox" checked={notifications.record_alerts} onChange={(event) => setNotifications((value) => ({ ...value, record_alerts: event.target.checked }))}/></label>
          <label className="notification-option"><span><strong>Editorial updates</strong><small>New stories, explainers and Sportmitr roundups.</small></span><input type="checkbox" checked={notifications.editorial_updates} onChange={(event) => setNotifications((value) => ({ ...value, editorial_updates: event.target.checked }))}/></label>
          <button className="admin-primary-button" disabled={saving}>{saving ? "Saving…" : "Save preferences"}</button>
          <p className="admin-security-note">These preferences are stored privately. Push and email delivery are not active yet, so saving preferences does not send notifications.</p>
        </form>
      )}
    </div>
  );
}
