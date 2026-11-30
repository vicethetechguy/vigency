"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff, RefreshCw } from "lucide-react";
import { useStripeNav } from "@/components/StripeTransition";
import { safeNext } from "@/lib/safe-next";
import { exchangeSession, friendlyAuthError, getSupabase } from "@/lib/supabase-client";
import { Shell } from "./Chrome";

/** Turns the ?code= in a Supabase link into a session (once), or reports why it couldn't. */
function useCodeSession() {
  const params = useSearchParams();
  const ran = useRef(false);
  const [state, setState] = useState<{ status: "working" | "ok" | "error"; token?: string; message?: string }>({ status: "working" });

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    (async () => {
      const urlError = params.get("error_description") || params.get("error");
      if (urlError) return setState({ status: "error", message: friendlyAuthError(urlError) });
      const code = params.get("code");
      const auth = getSupabase().auth;
      if (code) {
        const { data, error } = await auth.exchangeCodeForSession(code);
        if (error || !data.session) {
          return setState({
            status: "error",
            message: "This link was opened on a different device or has expired. If you just confirmed your email, it’s confirmed: sign in below.",
          });
        }
        return setState({ status: "ok", token: data.session.access_token });
      }
      const { data } = await auth.getSession();
      if (data.session) return setState({ status: "ok", token: data.session.access_token });
      setState({ status: "error", message: "That sign-in link has expired. Please sign in again." });
    })();
  }, [params]);

  return state;
}

function Callback() {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const go = useStripeNav();
  const session = useCodeSession();
  const [error, setError] = useState("");

  useEffect(() => {
    if (session.status !== "ok" || !session.token) return;
    exchangeSession(session.token)
      .then(() => go(next))
      .catch((e) => setError(e instanceof Error ? e.message : "Could not sign you in."));
  }, [session, go, next]);

  const message = error || session.message;
  return (
    <div className="vx-auth-card" role="status" aria-live="polite">
      {message ? (
        <>
          <h1 style={{ fontSize: 32 }}>Almost there</h1>
          <p className="vx-error">{message}</p>
          <button type="button" className="vx-btn vx-btn-yellow" onClick={() => go(`/signin?next=${encodeURIComponent(next)}`)}>Go to sign in</button>
        </>
      ) : (
        <>
          <RefreshCw size={28} className="spin" aria-hidden="true" />
          <h1 style={{ fontSize: 32 }}>Signing you in…</h1>
          <p className="vx-muted">One moment.</p>
        </>
      )}
    </div>
  );
}

function Reset() {
  const go = useStripeNav();
  const session = useCodeSession();
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError("Use a password of at least 8 characters.");
    setBusy(true);
    setError("");
    try {
      const { error } = await getSupabase().auth.updateUser({ password });
      if (error) throw error;
      const { data: s } = await getSupabase().auth.getSession();
      if (s.session) await exchangeSession(s.session.access_token);
      go("/dashboard");
    } catch (err) {
      setError(friendlyAuthError(err instanceof Error ? err.message : "Could not save your password."));
      setBusy(false);
    }
  };

  if (session.status === "working") {
    return (
      <div className="vx-auth-card" role="status">
        <RefreshCw size={28} className="spin" aria-hidden="true" />
        <h1 style={{ fontSize: 32 }}>Opening your reset link…</h1>
      </div>
    );
  }
  if (session.status === "error") {
    return (
      <div className="vx-auth-card">
        <h1 style={{ fontSize: 32 }}>Link expired</h1>
        <p className="vx-error" role="alert">{session.message ?? "Ask for a new reset link and open it on this device."}</p>
        <button type="button" className="vx-btn vx-btn-yellow" onClick={() => go("/signin")}>Back to sign in</button>
      </div>
    );
  }
  return (
    <form className="vx-auth-card" onSubmit={save} noValidate>
      <h1 style={{ fontSize: "clamp(28px, 1rem + 2vw, 38px)" }}>Choose a new password</h1>
      <div>
        <label htmlFor="new-pass" className="vx-label">New password</label>
        <div className="vx-pass">
          <input id="new-pass" type={show ? "text" : "password"} className="vx-input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        <p className="vx-muted" style={{ fontSize: 12.5, marginTop: 6 }}>At least 8 characters.</p>
      </div>
      {error && <p className="vx-error" role="alert">{error}</p>}
      <button type="submit" className="vx-btn vx-btn-yellow vx-btn-block" disabled={busy}>
        {busy && <RefreshCw size={18} className="spin" aria-hidden="true" />} Save password
      </button>
    </form>
  );
}

export function AuthCallbackPage() {
  return (
    <Shell>
      <section className="vx-wrap vx-auth">
        <Suspense fallback={<div className="vx-auth-card" style={{ minHeight: 240 }} />}>
          <Callback />
        </Suspense>
      </section>
    </Shell>
  );
}

export function ResetPasswordPage() {
  return (
    <Shell>
      <section className="vx-wrap vx-auth">
        <Suspense fallback={<div className="vx-auth-card" style={{ minHeight: 240 }} />}>
          <Reset />
        </Suspense>
      </section>
    </Shell>
  );
}
