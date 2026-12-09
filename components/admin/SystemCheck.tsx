"use client";

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react';

type Health = {
  database: { ok: true } | { ok: false; reason: string; detail: string };
  supabase: { ok: true } | { ok: false; detail: string };
  spyda: { ok: true } | { ok: false; detail: string };
  paystack: boolean;
  siteUrl: string | null;
};

const DB_HELP: Record<string, string> = {
  missing_settings: 'UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN is missing at your host. Add both, then redeploy.',
  unauthorized: 'The Upstash token is wrong for this database. Copy the REST token again from the Upstash console, then redeploy.',
  unreachable: 'The Upstash URL can’t be reached. Check UPSTASH_REDIS_REST_URL (it starts with https://) and that the database still exists.',
  command_failed: 'Upstash answered with an error. Check the database in the Upstash console.',
};

/** Live check of the settings the site needs. Shows what to fix, never the secret values. */
export function SystemCheck({ password }: { password: string }) {
  const [health, setHealth] = useState<Health | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/health', { headers: { 'x-admin-password': password }, cache: 'no-store' });
      if (res.ok) setHealth(await res.json());
    } finally {
      setLoading(false);
    }
  }, [password]);

  useEffect(() => {
    load();
  }, [load]);

  const rows: { label: string; ok: boolean; help: string }[] = health
    ? [
        {
          label: 'Database (Upstash Redis)',
          ok: health.database.ok,
          help: health.database.ok ? 'Connected. Accounts, courses, works and reviews can be saved.' : DB_HELP[health.database.reason] ?? health.database.detail,
        },
        {
          label: 'Sign in (Supabase)',
          ok: health.supabase.ok,
          help: health.supabase.ok
            ? 'Connected to your Supabase project.'
            : health.supabase.detail === 'missing_settings'
              ? 'Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then redeploy.'
              : `Can’t reach your Supabase project (${health.supabase.detail}). If the project is paused, restore it in the Supabase dashboard; if it was deleted, create a new one and update both settings, then redeploy.`,
        },
        {
          label: 'Spyda codes',
          ok: health.spyda.ok,
          help: health.spyda.ok
            ? 'Connected to the Spyda project. Generating codes can work.'
            : `${health.spyda.detail} Spyda cards can’t get codes until this is fixed.`,
        },
        {
          label: 'Payments (Paystack)',
          ok: health.paystack,
          help: health.paystack ? 'PAYSTACK_SECRET_KEY is set.' : 'Add PAYSTACK_SECRET_KEY, then redeploy, to sell courses.',
        },
      ]
    : [];

  return (
    <div className="panel adm-pad" style={{ display: 'grid', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>
          <span className="eyebrow">System check</span>
          <h2 style={{ marginTop: 8, fontSize: 22, letterSpacing: "-0.03em" }}>Live settings</h2>
        </div>
        <button type="button" onClick={load} className="round-btn" aria-label="Check again">
          <RefreshCw size={16} className={loading ? 'spin' : undefined} />
        </button>
      </div>
      {!health && !loading && <p className="form-error">Could not run the check.</p>}
      <ul style={{ display: 'grid', gap: 10, margin: 0, padding: 0, listStyle: 'none' }}>
        {rows.map((r) => (
          <li key={r.label} style={{ display: 'grid', gridTemplateColumns: '22px 1fr', gap: 10, alignItems: 'start' }}>
            {r.ok ? <CheckCircle2 size={20} color="#1fa463" aria-label="Working" /> : <XCircle size={20} color="#e91eae" aria-label="Not working" />}
            <div>
              <strong style={{ display: 'block', fontSize: 14 }}>{r.label}</strong>
              <span className="muted" style={{ fontSize: 13 }}>{r.help}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
