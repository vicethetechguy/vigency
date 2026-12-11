"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Ban, Check, Copy, Plus, RefreshCw, RotateCcw, Search, Ticket, Trash2, X } from 'lucide-react';
import type { Coupon, CouponKind } from '@/lib/coupons';

const EASE = [0.22, 1, 0.36, 1] as const;

type Target = { kind: CouponKind; id: string; title: string; price: number; label: string; live: boolean };
type Filter = 'all' | 'unused' | 'used' | 'off';

const naira = (n: number) => `₦${n.toLocaleString()}`;
const CHUNK = 200; // per request; matches MAX_CODES_PER_BATCH in lib/coupons.ts
const MAX_RUN = 1000;

function CopyBtn({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-outline btn-sm-adm"
      onClick={() => navigator.clipboard.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1600); })}
    >
      {done ? <Check size={14} /> : <Copy size={14} />} {done ? 'Copied' : label}
    </button>
  );
}

/** Search the shop and courses, pick what the codes unlock. */
function TargetPicker({ targets, value, onChange }: { targets: Target[]; value: Target | null; onChange: (t: Target | null) => void }) {
  const [q, setQ] = useState('');
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return targets.filter((t) => !s || t.title.toLowerCase().includes(s) || t.label.toLowerCase().includes(s)).slice(0, 8);
  }, [q, targets]);

  if (value) {
    return (
      <div className="adm-pick-chosen">
        <div>
          <strong>{value.title}</strong>
          <span>{value.label} · {naira(value.price)}{value.live ? '' : ' · hidden from the site'}</span>
        </div>
        <button type="button" className="btn btn-ghost-adm btn-sm-adm" onClick={() => onChange(null)}>Change</button>
      </div>
    );
  }
  return (
    <div className="adm-pick">
      <div className="adm-pick-search">
        <Search size={16} aria-hidden="true" />
        <label htmlFor="cp-search" className="sr-only">Search products and courses</label>
        <input id="cp-search" className="adm-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Spyda cards, prompt systems, tools, courses…" autoComplete="off" />
      </div>
      {targets.length === 0 ? (
        <p className="adm-hint">Add a product in Shop or a course in Courses first.</p>
      ) : shown.length === 0 ? (
        <p className="adm-hint">Nothing matches &ldquo;{q}&rdquo;.</p>
      ) : (
        <ul className="adm-pick-list" aria-label="Results">
          {shown.map((t) => (
            <li key={`${t.kind}-${t.id}`}>
              <button type="button" onClick={() => onChange(t)}>
                <span className={`adm-badge ${t.kind === 'course' ? 'is-open' : 'is-full'}`}>{t.label}</span>
                <span className="adm-pick-title">{t.title}</span>
                <span className="adm-pick-price">{naira(t.price)}</span>
                {!t.live && <span className="adm-badge is-closing">Hidden</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function CouponsAdmin({ password }: { password: string }) {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [targets, setTargets] = useState<Target[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [target, setTarget] = useState<Target | null>(null);
  const [count, setCount] = useState('1');
  const [maxUses, setMaxUses] = useState('1');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [fresh, setFresh] = useState<Coupon[]>([]);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const stopRef = useRef(false);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [busy, setBusy] = useState('');
  const auth = { 'x-admin-password': password, 'Content-Type': 'application/json' };

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/coupons', { headers: { 'x-admin-password': password } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load coupons.');
      setCoupons(data.coupons || []);
      setTargets(data.targets || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load coupons.');
    } finally {
      setLoading(false);
    }
  }, [password]);

  useEffect(() => {
    load();
  }, [load]);

  const priceOf = useMemo(() => new Map(targets.map((t) => [`${t.kind}:${t.id}`, t.price])), [targets]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return setFormError('Pick a product or course first.');
    const total = Math.round(Number(count));
    if (!(total >= 1 && total <= MAX_RUN)) return setFormError(`Make between 1 and ${MAX_RUN.toLocaleString()} codes.`);
    setSaving(true);
    setFormError('');
    stopRef.current = false;
    const batchId = Math.random().toString(36).slice(2, 10);
    const made: Coupon[] = [];
    setProgress({ done: 0, total });
    try {
      // Back-to-back requests so any amount works.
      while (made.length < total && !stopRef.current) {
        const res = await fetch('/api/admin/coupons', {
          method: 'POST',
          headers: auth,
          body: JSON.stringify({ kind: target.kind, targetId: target.id, count: Math.min(CHUNK, total - made.length), maxUses: Number(maxUses), note, batchId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not create the codes.');
        if (!data.coupons.length) break;
        made.push(...data.coupons);
        setProgress({ done: made.length, total });
      }
      setFresh(made);
      setCoupons((list) => [...made, ...list]);
      setCreating(false);
      setTarget(null);
      setCount('1');
      setMaxUses('1');
      setNote('');
    } catch (err) {
      const why = err instanceof Error ? err.message : 'Could not create the codes.';
      if (made.length) {
        setFresh(made);
        setCoupons((list) => [...made, ...list]);
      }
      setFormError(made.length ? `${made.length} of ${total} codes made, then it stopped: ${why}` : why);
    } finally {
      setSaving(false);
      setProgress(null);
    }
  };

  const setStatus = async (code: string, status: Coupon['status']) => {
    setBusy(code);
    try {
      const res = await fetch(`/api/admin/coupons/${encodeURIComponent(code)}`, { method: 'PATCH', headers: auth, body: JSON.stringify({ status }) });
      const data = await res.json();
      if (res.ok) setCoupons((list) => list.map((c) => (c.code === code ? data.coupon : c)));
    } finally {
      setBusy('');
    }
  };

  const remove = async (code: string) => {
    if (!window.confirm(`Delete ${code}? Anyone holding it won't be able to use it.`)) return;
    setBusy(code);
    try {
      const res = await fetch(`/api/admin/coupons/${encodeURIComponent(code)}`, { method: 'DELETE', headers: { 'x-admin-password': password } });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setCoupons((list) => list.filter((c) => c.code !== code));
        setFresh((list) => list.filter((c) => c.code !== code));
      } else window.alert(data.error || 'Could not delete the code.');
    } finally {
      setBusy('');
    }
  };

  const used = (c: Coupon) => c.redemptions.length;
  const left = (c: Coupon) => Math.max(0, c.maxUses - used(c));
  const shown = coupons.filter((c) => {
    if (filter === 'unused' && (c.status !== 'active' || left(c) === 0)) return false;
    if (filter === 'used' && used(c) === 0) return false;
    if (filter === 'off' && c.status !== 'disabled') return false;
    const s = q.trim().toLowerCase();
    if (!s) return true;
    return [c.code, c.targetTitle, c.note, ...c.redemptions.flatMap((r) => [r.name, r.email])].some((v) => v.toLowerCase().includes(s));
  });

  const unusedCount = coupons.filter((c) => c.status === 'active' && left(c) > 0).length;
  const redemptions = coupons.reduce((n, c) => n + used(c), 0);
  const value = coupons.reduce((n, c) => n + used(c) * (priceOf.get(`${c.kind}:${c.targetId}`) ?? 0), 0);

  return (
    <div className="adm-stack">
      <div className="adm-head">
        <div>
          <span className="eyebrow eyebrow-pink">Business</span>
          <h1>Coupons</h1>
          <p>Sell a product or course by hand: take payment yourself, then give the buyer a code. They redeem it on their dashboard and get it straight away, no Paystack.</p>
        </div>
        <div className="adm-head-actions">
          <button type="button" onClick={load} className="round-btn" aria-label="Refresh"><RefreshCw size={16} className={loading ? 'spin' : undefined} /></button>
          {!creating && <button type="button" className="btn btn-ink" onClick={() => { setCreating(true); setFresh([]); }}><Plus size={16} /> Create codes</button>}
        </div>
      </div>

      <div className="adm-stats">
        <div className="tile tile-pink adm-stat"><span className="skill-n">Ready to give out</span><strong>{unusedCount}</strong></div>
        <div className="tile tile-plum adm-stat"><span className="skill-n">Redeemed</span><strong>{redemptions}</strong></div>
        <div className="tile tile-pink adm-stat"><span className="skill-n">Value redeemed</span><strong>{naira(value)}</strong></div>
      </div>

      <AnimatePresence>
        {creating && (
          <motion.form onSubmit={create} className="panel adm-form" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.35, ease: EASE }}>
            <div className="panel-head">
              <h2>Create coupon codes</h2>
              <button type="button" onClick={() => setCreating(false)} className="round-btn" aria-label="Close form"><X size={16} /></button>
            </div>
            <div className="adm-form-grid" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
              <div className="adm-fields">
                <div className="adm-field adm-full">
                  <span className="adm-label">What the codes unlock</span>
                  <TargetPicker targets={targets} value={target} onChange={setTarget} />
                </div>
                <div className="adm-field">
                  <label htmlFor="cp-count" className="adm-label">How many codes</label>
                  <input id="cp-count" type="number" min={1} max={MAX_RUN} step={1} inputMode="numeric" className="adm-input" value={count} onChange={(e) => setCount(e.target.value)} required />
                  <p className="adm-hint">One per buyer. Any amount up to {MAX_RUN.toLocaleString()}.</p>
                </div>
                <div className="adm-field">
                  <label htmlFor="cp-uses" className="adm-label">Uses per code</label>
                  <input id="cp-uses" type="number" min={1} max={1000} step={1} inputMode="numeric" className="adm-input" value={maxUses} onChange={(e) => setMaxUses(e.target.value)} required />
                  <p className="adm-hint">Keep 1 for a code you sold to one person. Each account can use a code once.</p>
                </div>
                <div className="adm-field adm-full">
                  <label htmlFor="cp-note" className="adm-label">Note (only you see this)</label>
                  <input id="cp-note" className="adm-input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="e.g. Tolu, paid ₦25,000 by transfer on 12 Dec" />
                </div>
              </div>
            </div>
            {progress && (
              <div className="adm-progress" style={{ padding: '0 20px 12px' }} role="progressbar" aria-label="Creating codes" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done}>
                <div className="adm-progress-bar"><span style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }} /></div>
                <span>{progress.done.toLocaleString()} of {progress.total.toLocaleString()} codes</span>
              </div>
            )}
            <div className="adm-form-foot">
              {formError && <p className="form-error" role="alert">{formError}</p>}
              {saving ? (
                <button type="button" className="btn btn-ghost-adm" onClick={() => { stopRef.current = true; }}>Stop</button>
              ) : (
                <button type="button" className="btn btn-ghost-adm" onClick={() => setCreating(false)}>Cancel</button>
              )}
              <button type="submit" disabled={saving || !target} className="btn btn-ink">{saving ? 'Creating…' : `Create ${Number(count) > 1 ? `${count} codes` : 'code'}`}</button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {fresh.length > 0 && (
        <motion.div className="panel adm-fresh" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }} role="status">
          <div className="panel-head">
            <h2>{fresh.length === 1 ? 'Your code is ready' : `${fresh.length} codes ready`} · {fresh[0].targetTitle}</h2>
            <div style={{ display: 'flex', gap: 6 }}>
              <CopyBtn text={fresh.map((c) => c.code).join('\n')} label={fresh.length > 1 ? 'Copy all' : 'Copy'} />
              <button type="button" onClick={() => setFresh([])} className="round-btn" aria-label="Dismiss"><X size={16} /></button>
            </div>
          </div>
          <div className="adm-fresh-codes" style={{ maxHeight: 260, overflowY: 'auto' }}>
            {fresh.map((c) => <code key={c.code} className="adm-code">{c.code}</code>)}
          </div>
          <p className="adm-hint adm-pad" style={{ paddingTop: 0 }}>Send the buyer their code. They go to vigencypromo.xyz/dashboard, sign in and enter it under &ldquo;Redeem a code&rdquo;.</p>
        </motion.div>
      )}

      <div className="panel">
        <div className="adm-coupon-tools">
          <div className="adm-pick-search" style={{ flex: '1 1 260px' }}>
            <Search size={16} aria-hidden="true" />
            <label htmlFor="cp-find" className="sr-only">Search codes</label>
            <input id="cp-find" className="adm-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search code, product, note or buyer" />
          </div>
          <div className="adm-seg" role="group" aria-label="Show">
            {([['all', 'All'], ['unused', 'Unused'], ['used', 'Used'], ['off', 'Off']] as [Filter, string][]).map(([id, label]) => (
              <label key={id} className={filter === id ? 'is-active' : undefined}>
                <input type="radio" name="cp-filter" className="sr-only" checked={filter === id} onChange={() => setFilter(id)} />
                {label}
              </label>
            ))}
          </div>
        </div>

        {error ? (
          <p className="adm-pad form-error">{error}</p>
        ) : !loading && coupons.length === 0 ? (
          <div className="adm-empty">
            <span className="spark"><Ticket size={18} /></span>
            <h2>No coupon codes yet</h2>
            <p>Create codes for any shop product or course, then hand them to people who paid you directly.</p>
          </div>
        ) : shown.length === 0 ? (
          <p className="adm-pad adm-hint">No codes match.</p>
        ) : (
          <ul className="adm-rows">
            {shown.map((c) => {
              const u = used(c);
              const state = c.status === 'disabled' ? ['Off', 'is-full'] : left(c) === 0 ? ['Used', 'is-closing'] : u > 0 ? ['Partly used', 'is-closing'] : ['Unused', 'is-open'];
              return (
                <li key={c.code} className="adm-row" style={{ alignItems: 'flex-start' }}>
                  <div className="adm-row-text" style={{ flex: '1 1 320px' }}>
                    <div className="adm-row-title">
                      <code className="adm-code" style={{ fontSize: 14 }}>{c.code}</code>
                      <span className={`adm-badge ${state[1]}`}>{state[0]}</span>
                      <span className="adm-badge is-full">{c.kind === 'course' ? 'Course' : 'Shop'}</span>
                    </div>
                    <p><strong>{c.targetTitle}</strong> · {u}/{c.maxUses} used · made {new Date(c.createdAt).toLocaleDateString('en-GB')}</p>
                    {c.note && <p>Note: {c.note}</p>}
                    {c.redemptions.map((r) => (
                      <p key={r.reference}>Redeemed by {r.name} · {r.email} · {new Date(r.at).toLocaleString('en-GB')}</p>
                    ))}
                  </div>
                  <div className="adm-row-actions">
                    <CopyBtn text={c.code} />
                    {c.status === 'active' ? (
                      <button type="button" className="btn btn-ghost-adm btn-sm-adm" disabled={busy === c.code} onClick={() => setStatus(c.code, 'disabled')}><Ban size={14} /> Switch off</button>
                    ) : (
                      <button type="button" className="btn btn-ghost-adm btn-sm-adm" disabled={busy === c.code} onClick={() => setStatus(c.code, 'active')}><RotateCcw size={14} /> Switch on</button>
                    )}
                    {u === 0 && (
                      <button type="button" className="btn btn-ghost-adm btn-sm-adm" disabled={busy === c.code} onClick={() => remove(c.code)} aria-label={`Delete ${c.code}`}><Trash2 size={14} /></button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
