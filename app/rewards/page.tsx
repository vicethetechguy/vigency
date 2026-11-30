"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Asterisk } from "lucide-react";
import { Logo } from "@/components/ui";

export default function RewardsPage() {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [stats, setStats] = useState<{ count: number; target: number; reward: number; earned: boolean } | null>(null);

  const checkStats = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || code.length !== 8) {
      setError("Please enter a valid 8-character referral code.");
      return;
    }

    setLoading(true);
    setError("");
    setStats(null);

    try {
      const res = await fetch(`/api/referrals/stats?code=${code.toUpperCase()}`);
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to fetch stats");

      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="site solo-page">
      <header className="site-header solo-header">
        <div className="wrap header-bar">
          <Link href="/" className="logo-chip" aria-label="Vigency home">
            <Logo />
          </Link>
          <Link href="/" className="pill pill-line">Back to home</Link>
        </div>
      </header>

      <section className="wrap solo" aria-labelledby="rewards-title">
        <div className="card-ink solo-intro">
          <span className="tag tag-dark">Referral rewards</span>
          <h1 id="rewards-title">
            Rewards <em>tracker</em>
          </h1>
          <p>Enter your referral code to see your progress toward your 1,000 Spyda credits bonus.</p>
          <span className="notch" aria-hidden="true">
            <span className="notch-btn"><Asterisk size={20} strokeWidth={2.5} /></span>
          </span>
        </div>

        <div className="solo-side">
          <div className="solo-card">
            <h2>Check your progress</h2>
            <p>Your code is the 8 characters at the end of your referral link.</p>
            <form onSubmit={checkStats} className="form-stack">
              <div>
                <label htmlFor="ref-code" className="field-label">Your referral code</label>
                <input
                  id="ref-code"
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. A1B2C3D4"
                  maxLength={8}
                  autoComplete="off"
                  className="field"
                />
              </div>

              {error && <p className="form-error" role="alert">{error}</p>}

              <button type="submit" disabled={loading || code.length !== 8} className="btn btn-ink btn-block">
                {loading ? "Checking..." : "Check progress"} <ArrowRight size={16} aria-hidden="true" />
              </button>
            </form>
          </div>

          <AnimatePresence>
            {stats && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="stat-card"
                aria-live="polite"
              >
                <div className="stat-head">
                  <div>
                    <span className="skill-n">Referrals</span>
                    <strong>
                      {stats.count} <span>/ {stats.target}</span>
                    </strong>
                  </div>
                  {stats.earned && <span className="status-pill">Reward earned</span>}
                </div>

                <div className="progress">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, (stats.count / stats.target) * 100)}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                  />
                </div>

                <p className="stat-note">
                  {stats.earned
                    ? "Congratulations! Your 1,000 credit bonus has been sent to your WhatsApp."
                    : `${stats.target - stats.count} more to unlock 1,000 Spyda credits.`}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </main>
  );
}
