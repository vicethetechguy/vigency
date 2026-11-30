"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Eye, EyeOff, RefreshCw } from "lucide-react";
import { useStripeNav } from "@/components/StripeTransition";
import { Shell } from "./Chrome";

/** Only same-site paths are allowed as a return address. */
function safeNext(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/dashboard";
  return value;
}

function Form() {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const go = useStripeNav();
  const [mode, setMode] = useState<"signin" | "signup">(params.get("mode") === "signup" ? "signup" : "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(mode === "signin" ? "/api/auth/signin" : "/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "signin" ? { email, password } : { name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      go(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  };

  return (
    <form className="vx-auth-card" onSubmit={submit} noValidate>
      <div className="vx-switch" role="tablist" aria-label="Account">
        <button type="button" role="tab" aria-selected={mode === "signin"} className={mode === "signin" ? "is-on" : undefined} onClick={() => { setMode("signin"); setError(""); }}>
          Sign in
        </button>
        <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "is-on" : undefined} onClick={() => { setMode("signup"); setError(""); }}>
          Create account
        </button>
      </div>

      <h2 style={{ fontSize: 30 }}>{mode === "signin" ? "Welcome back" : "Create your account"}</h2>
      <p className="vx-muted">
        {mode === "signin" ? "Sign in to comment on projects, save favourites and see your courses." : "It takes a few seconds. You’ll use it to comment, save favourites and get courses."}
      </p>

      {mode === "signup" && (
        <div>
          <label htmlFor="au-name" className="vx-label">Your name</label>
          <input id="au-name" className="vx-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={60} />
        </div>
      )}
      <div>
        <label htmlFor="au-email" className="vx-label">Email</label>
        <input id="au-email" type="email" className="vx-input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" required />
      </div>
      <div>
        <label htmlFor="au-pass" className="vx-label">Password</label>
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

      {error && <p className="vx-error" role="alert">{error}</p>}

      <button type="submit" className="vx-btn vx-btn-yellow vx-btn-block" disabled={busy}>
        {busy && <RefreshCw size={18} className="spin" aria-hidden="true" />}
        {mode === "signin" ? "Sign in" : "Create account"}
      </button>
    </form>
  );
}

export function SignIn() {
  return (
    <Shell>
      <section className="vx-wrap vx-auth" aria-label="Sign in">
        <motion.div className="vx-auth-intro" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
          <span className="vx-eyebrow" style={{ color: "var(--ink)" }}>Your Vigency account</span>
          <h1>Comment, save and learn</h1>
          <p style={{ maxWidth: "40ch", fontWeight: 500 }}>Rate the projects you love, keep your favourites and find every course you&rsquo;ve paid for in one dashboard.</p>
        </motion.div>
        <Suspense fallback={<div className="vx-auth-card" />}>
          <Form />
        </Suspense>
      </section>
    </Shell>
  );
}
