import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, LockKeyhole, Mail, ShieldCheck, UserRound } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

type AuthMode = "login" | "signup" | "forgot" | "reset";
const copy: Record<AuthMode, { title: string; intro: string; button: string }> = {
  login: { title: "Welcome back", intro: "Sign in to follow your sports, teams and athletes.", button: "Sign in" },
  signup: { title: "Create your Sportmitr account", intro: "Save your favourites and make your sports home your own.", button: "Create account" },
  forgot: { title: "Reset your password", intro: "We’ll send a secure password reset link to your email address.", button: "Send reset link" },
  reset: { title: "Choose a new password", intro: "Use a strong password you do not use on another site.", button: "Update password" },
};

export default function AuthPage({ mode }: { mode: AuthMode }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [resetSessionReady, setResetSessionReady] = useState(mode !== "reset");
  const details = copy[mode];

  useEffect(() => {
    if (mode !== "reset" || !supabase) return;
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setResetSessionReady(Boolean(data.session));
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active && session) setResetSessionReady(true);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [mode]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || busy) return;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
        navigate("/account", { replace: true });
      } else if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin + "/account",
            data: { display_name: name.trim() },
          },
        });
        if (authError) throw authError;
        if (data.session) navigate("/account", { replace: true });
        else setNotice("Check your inbox for the confirmation email. Your account is ready after you confirm your address.");
      } else if (mode === "forgot") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin + "/reset-password",
        });
        if (authError) throw authError;
        setNotice("If an account exists for that address, a password reset link has been sent.");
      } else {
        if (!resetSessionReady) throw new Error("Open the latest password reset link from your email first.");
        if (password !== confirmPassword) throw new Error("The passwords do not match.");
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;
        setNotice("Your password has been updated.");
        window.setTimeout(() => navigate("/account", { replace: true }), 700);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!supabase) {
    return <div className="auth-layout"><section className="auth-panel"><h1>{details.title}</h1><p>The account service is not configured on this deployment.</p></section></div>;
  }

  return (
    <div className="auth-layout">
      <section className="auth-panel">
        <Link className="auth-back-link" to="/"><ArrowLeft size={16}/> Back to Sportmitr</Link>
        <div className="auth-brand-mark"><ActivityMark /></div>
        <h1>{details.title}</h1>
        <p className="auth-intro">{details.intro}</p>
        {mode === "reset" && !resetSessionReady ? (
          <div className="auth-message auth-message-error" role="status">
            This reset link is not active. Request a new link and open it on this device.
            <Link to="/forgot-password">Request another link</Link>
          </div>
        ) : (
          <form className="auth-form" onSubmit={submit}>
            {mode === "signup" && <label>Your name<span className="auth-input-wrap"><UserRound size={17}/><input autoComplete="name" maxLength={60} required value={name} onChange={(event) => setName(event.target.value)} placeholder="Your display name"/></span></label>}
            {mode !== "reset" && <label>Email address<span className="auth-input-wrap"><Mail size={17}/><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com"/></span></label>}
            {(mode === "login" || mode === "signup" || mode === "reset") && <label>{mode === "reset" ? "New password" : "Password"}<span className="auth-input-wrap"><LockKeyhole size={17}/><input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters"/></span></label>}
            {mode === "reset" && <label>Confirm new password<span className="auth-input-wrap"><LockKeyhole size={17}/><input type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter the password again"/></span></label>}
            <button className="auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : details.button} <ArrowRight size={17}/></button>
          </form>
        )}
        {error && <p className="auth-message auth-message-error" role="alert">{error}</p>}
        {notice && <p className="auth-message auth-message-success" role="status">{notice}</p>}
        <div className="auth-links">
          {mode === "login" && <><Link to="/forgot-password">Forgot password?</Link><span>New to Sportmitr? <Link to="/signup">Create an account</Link></span></>}
          {mode === "signup" && <span>Already have an account? <Link to="/login">Sign in</Link></span>}
          {mode === "forgot" && <Link to="/login">Back to sign in</Link>}
          {mode === "reset" && <Link to="/login">Return to sign in</Link>}
        </div>
        <p className="auth-privacy"><ShieldCheck size={15}/> Your favourites and profile details are private to your account.</p>
      </section>
      <aside className="auth-aside" aria-label="Sportmitr account benefits">
        <div className="auth-aside-rule"/>
        <p className="auth-aside-kicker">YOUR SPORTS. YOUR WAY.</p>
        <h2>Make every match closer.</h2>
        <p>Keep the sports, teams, athletes and competitions you care about in one place.</p>
        <div className="auth-aside-list"><span><ShieldCheck size={17}/> Private account preferences</span><span><UserRound size={17}/> Personalised favourites</span><span><LockKeyhole size={17}/> Secure email verification</span></div>
      </aside>
    </div>
  );
}

function ActivityMark() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12h4l2.2-6 4.1 12 2.3-6h6.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}