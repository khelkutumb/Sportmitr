import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Bell, Check, Heart, LogOut, Mail, ShieldCheck, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

type SportRow = { id: string; slug: string; name: Record<string, string> };
type FavouriteRow = { id: string; entity_id: string };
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
  const [preferredLanguage, setPreferredLanguage] = useState<"en" | "hi">(language);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [sports, setSports] = useState<SportRow[]>([]);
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
        setChecking(false);
      }
    });
    const { data: listener } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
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
      const [sportRows, favouriteRows] = await Promise.all([
        client.from("sports").select("id,slug,name").eq("is_active", true).order("display_order"),
        client.from("user_favourites").select("id,entity_id").eq("user_id", session.user.id).eq("entity_type", "sport"),
      ]);
      if (sportRows.error) throw sportRows.error;
      if (favouriteRows.error) throw favouriteRows.error;
      setSports((sportRows.data ?? []) as unknown as SportRow[]);
      setFavourites((favouriteRows.data ?? []) as FavouriteRow[]);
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
  }, [client, session?.user.id, mode]);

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

  async function toggleFavourite(sport: SportRow) {
    if (!client || !session) return;
    setSaving(true);
    setMessage("");
    const current = favourites.find((item) => item.entity_id === sport.id);
    if (current) {
      const { error } = await client.from("user_favourites")
        .delete().eq("id", current.id).eq("user_id", session.user.id);
      if (error) setMessage(error.message);
      else setFavourites((items) => items.filter((item) => item.id !== current.id));
    } else {
      const { data, error } = await client.from("user_favourites")
        .insert({ user_id: session.user.id, entity_type: "sport", entity_id: sport.id })
        .select("id,entity_id").single();
      if (error) setMessage(error.message);
      else if (data) setFavourites((items) => [...items, data as FavouriteRow]);
    }
    setSaving(false);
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

  const pageTitle = mode === "account" ? "Your Sportmitr account" : mode === "favourites" ? "Your favourite sports" : "Notification preferences";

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
          <label>Display name<input type="text" maxLength={60} value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="How should we address you?"/></label>
          <label>Preferred language<select value={preferredLanguage} onChange={(event) => setPreferredLanguage(event.target.value === "hi" ? "hi" : "en")}><option value="en">English</option><option value="hi">हिन्दी</option></select></label>
          <button className="admin-primary-button" disabled={saving}>{saving ? "Saving…" : "Save profile"}</button>
        </form>
        <div className="user-settings-grid">
          <Link className="user-setting-link" to="/favourites"><Heart size={20}/><span><strong>Favourite sports</strong><small>Keep your interests close at hand.</small></span></Link>
          <Link className="user-setting-link" to="/notifications"><Bell size={20}/><span><strong>Notification preferences</strong><small>Choose the alerts that matter to you.</small></span></Link>
        </div>
        </>
      )}

      {mode === "favourites" && (
        <section className="content-card user-favourites">
          <div className="section-heading"><div><span className="eyebrow">YOUR INTERESTS</span><h2>Choose sports to follow</h2></div><span className="favourite-count">{favourites.length} saved</span></div>
          <div className="sports-grid">{sports.map((sport) => {
            const active = favourites.some((item) => item.entity_id === sport.id);
            const name = sport.name?.[language] ?? sport.name?.en ?? sport.slug;
            return <button key={sport.id} type="button" className={"favourite-sport-button" + (active ? " selected" : "")} onClick={() => void toggleFavourite(sport)} disabled={saving}>
              <span><Star size={16} fill={active ? "currentColor" : "none"}/><strong>{name}</strong></span>{active && <Check size={16}/>}
            </button>;
          })}</div>
        </section>
      )}

      {mode === "notifications" && (
        <form className="content-card notification-settings" onSubmit={saveNotifications}>
          <div className="section-heading"><div><span className="eyebrow">YOUR ALERTS</span><h2>Choose what Sportmitr can notify you about</h2></div></div>
          <label className="notification-option"><span><strong>Match reminders</strong><small>Reminders for matches and competitions you follow.</small></span><input type="checkbox" checked={notifications.match_reminders} onChange={(event) => setNotifications((value) => ({ ...value, match_reminders: event.target.checked }))}/></label>
          <label className="notification-option"><span><strong>Record alerts</strong><small>Updates when verified sporting records are added.</small></span><input type="checkbox" checked={notifications.record_alerts} onChange={(event) => setNotifications((value) => ({ ...value, record_alerts: event.target.checked }))}/></label>
          <label className="notification-option"><span><strong>Editorial updates</strong><small>New stories, explainers and Sportmitr roundups.</small></span><input type="checkbox" checked={notifications.editorial_updates} onChange={(event) => setNotifications((value) => ({ ...value, editorial_updates: event.target.checked }))}/></label>
          <button className="admin-primary-button" disabled={saving}>{saving ? "Saving…" : "Save preferences"}</button>
          <p className="admin-security-note">These preferences are stored privately. Push and email delivery will be connected in a later notification phase.</p>
        </form>
      )}
    </div>
  );
}
