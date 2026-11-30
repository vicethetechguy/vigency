"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Eye, EyeOff, Mail, RefreshCw } from "lucide-react";
import { useStripeNav } from "@/components/StripeTransition";
import { safeNext } from "@/lib/safe-next";
import { exchangeSession, friendlyAuthError, getSupabase, supabaseConfigured } from "@/lib/supabase-client";
import { Shell } from "./Chrome";

type Mode = "signin" | "signup" | "forgot";

function Card() {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const go = useStripeNav();
  const [mode, setMode] = useState<Mode>(params.get("mode") === "signup" ? "signup" : "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(params.get("error") === "callback" ? "That link has expired or was already used. Please sign in again." : "");
  const [sent, setSent] = useState<"" | "confirm" | "reset">("");

  const callback = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  const switchMode = (m: Mode) => {
    setMode(m);
    setError("");
    setSent("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const auth = getSupabase().auth;
    try {
      if (mode === "forgot") {
        const { error } = await auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/auth/reset` });
        if (error) throw error;
        setSent("reset");
        return;
      }
      if (mode === "signup") {
        if (name.trim().length < 2) throw new Error("Enter your name.");
        if (password.length < 8) throw new Error("Use a password of at least 8 characters.");
        const { data, error } = await auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: name.trim() }, emailRedirectTo: callback() },
        });
        if (error) throw error;
        if (data.session) {
          await exchangeSession(data.session.access_token);
          go(next);
          return;
        }
        if (data.user && data.user.identities?.length === 0) throw new Error("User already registered");
        setSent("confirm");
        return;
      }
      const { data, error } = await auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      await exchangeSession(data.session.access_token);
      go(next);
    } catch (err) {
      setError(friendlyAuthError(err instanceof Error ? err.message : "Something went wrong."));
    } finally {
      setBusy(false);
    }
  };

  if (!supabaseConfigured()) {
    return (
      <div className="vx-auth-card">
        <h1 style={{ fontSize: 32 }}>Sign in</h1>
        <p className="vx-error" role="alert">Sign-in isn&rsquo;t set up on this site yet. Please try again soon.</p>
      </div>
    );
  }

  if (sent) {
    return (
      <div className="vx-auth-card" role="status">
        <span className="vx-skill-icon" style={{ background: "var(--yellow)", color: "var(--ink)" }}><Mail size={20} aria-hidden="true" /></span>
        <h1 style={{ fontSize: "clamp(28px, 1rem + 2vw, 38px)" }}>Check your email</h1>
        <p className="vx-muted">
          {sent === "confirm"
            ? <>We sent a confirmation link to <strong style={{ color: "var(--text)" }}>{email}</strong>. Open it on this device to finish creating your account.</>
            : <>If <strong style={{ color: "var(--text)" }}>{email}</strong> has an account, we sent a link to set a new password.</>}
        </p>
        <p className="vx-muted" style={{ fontSize: 13 }}>Can&rsquo;t find it? Check your spam or promotions folder.</p>
        <button type="button" className="vx-btn vx-btn-dark" onClick={() => switchMode("signin")}>Back to sign in</button>
      </div>
    );
  }

  return (
    <form className="vx-auth-card" onSubmit={submit} noValidate>
      {mode !== "forgot" && (
        <div className="vx-switch" role="tablist" aria-label="Account">
          <button type="button" role="tab" aria-selected={mode === "signin"} className={mode === "signin" ? "is-on" : undefined} onClick={() => switchMode("signin")}>Sign in</button>
          <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "is-on" : undefined} onClick={() => switchMode("signup")}>Create account</button>
        </div>
      )}

      <h1 style={{ fontSize: "clamp(28px, 1rem + 2vw, 38px)" }}>
        {mode === "signin" ? "Welcome back" : mode === "signup" ? "Create your account" : "Reset your password"}
      </h1>
      <p className="vx-muted">
        {mode === "forgot"
          ? "Enter your email and we’ll send you a link to choose a new password."
          : "Comment on projects, save favourites and see the courses you’ve paid for."}
      </p>


      {mode === "signup" && (
        <div>
          <label htmlFor="au-name" className="vx-label">Your name</label>
          <input id="au-name" className="vx-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={60} required />
        </div>
      )}
      <div>
        <label htmlFor="au-email" className="vx-label">Email</label>
        <input id="au-email" type="email" className="vx-input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" required />
      </div>
      {mode !== "forgot" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <label htmlFor="au-pass" className="vx-label">Password</label>
            {mode === "signin" && (
              <button type="button" className="vx-link-btn" onClick={() => switchMode("forgot")}>Forgot password?</button>
            )}
          </div>
          <div className="vx-pass">
            <input
              id="au-pass"
              type={show ? "text" : "password"}
              className="vx-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              minLength={8}
              required
            />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {mode === "signup" && <p className="vx-muted" style={{ fontSize: 12.5, marginTop: 6 }}>At least 8 characters.</p>}
        </div>
      )}

      {error && <p className="vx-error" role="alert">{error}</p>}

      <button type="submit" className="vx-btn vx-btn-yellow vx-btn-block" disabled={busy}>
        {busy ? <RefreshCw size={18} className="spin" aria-hidden="true" /> : mode === "forgot" ? <Check size={18} aria-hidden="true" /> : null}
        {mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
      </button>

      {mode === "forgot" && (
        <button type="button" className="vx-link-btn" style={{ justifySelf: "center" }} onClick={() => switchMode("signin")}>Back to sign in</button>
      )}
    </form>
  );
}

export function SignIn() {
  return (
    <Shell>
      <section className="vx-wrap vx-auth" aria-label="Sign in">
        <Suspense fallback={<div className="vx-auth-card" style={{ minHeight: 420 }} />}>
          <Card />
        </Suspense>
      </section>
    </Shell>
  );
}
