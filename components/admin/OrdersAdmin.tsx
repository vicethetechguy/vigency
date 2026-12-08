"use client";

import { useCallback, useEffect, useState } from 'react';
import { Check, RefreshCw, ShoppingBag } from 'lucide-react';
import type { Order } from '@/lib/orders';
import { CATEGORY_LABEL } from '@/lib/product-types';

/** Shop orders. Deliver digital tools here; retry Spyda codes that failed to generate. */
export function OrdersAdmin({ password }: { password: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [delivering, setDelivering] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const auth = { 'x-admin-password': password, 'Content-Type': 'application/json' };

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/orders', { headers: { 'x-admin-password': password } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load orders.');
      setOrders(data.orders || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load orders.');
    } finally {
      setLoading(false);
    }
  }, [password]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (ref: string, body: object) => {
    setBusy(ref);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(ref)}`, { method: 'PATCH', headers: auth, body: JSON.stringify(body) });
      const data = await res.json();
      if (res.ok && data.order) setOrders((list) => list.map((o) => (o.reference === ref ? data.order : o)));
    } finally {
      setBusy('');
      setDelivering(null);
      setNote('');
    }
  };

  const waiting = orders.filter((o) => o.status !== 'delivered').length;

  return (
    <div className="adm-stack">
      <div className="adm-head">
        <div>
          <span className="eyebrow eyebrow-pink">Business</span>
          <h1>Orders</h1>
          <p>Shop purchases. Spyda codes and downloads deliver themselves; digital tools wait for you to deliver them here.</p>
        </div>
        <div className="adm-head-actions">
          <button type="button" onClick={load} className="round-btn" aria-label="Refresh"><RefreshCw size={16} className={loading ? 'spin' : undefined} /></button>
        </div>
      </div>
      <div className="adm-stats">
        <div className="tile tile-pink adm-stat"><span className="skill-n">Waiting for you</span><strong>{waiting}</strong></div>
        <div className="tile tile-plum adm-stat"><span className="skill-n">Shop revenue</span><strong>₦{orders.reduce((s, o) => s + o.amountNGN, 0).toLocaleString()}</strong></div>
      </div>
      <div className="panel">
        {error ? (
          <p className="adm-pad form-error">{error}</p>
        ) : !loading && orders.length === 0 ? (
          <div className="adm-empty">
            <span className="spark"><ShoppingBag size={18} /></span>
            <h2>No orders yet</h2>
            <p>When someone buys from the shop, the order shows up here.</p>
          </div>
        ) : (
          <ul className="adm-rows">
            {orders.map((o) => (
              <li key={o.reference} className="adm-row" style={{ alignItems: 'flex-start' }}>
                <div className="adm-row-text" style={{ flex: '1 1 320px' }}>
                  <div className="adm-row-title">
                    <strong>{o.productTitle}</strong>
                    <span className="adm-badge is-full">{CATEGORY_LABEL[o.category]}</span>
                    <span className={`adm-badge ${o.status === 'delivered' ? 'is-open' : 'is-closing'}`}>{o.status === 'delivered' ? 'Delivered' : 'Waiting'}</span>
                  </div>
                  <p>{o.name} · {o.email} · ₦{o.amountNGN.toLocaleString()} · {new Date(o.paidAt).toLocaleString()}</p>
                  {o.code && <p>Code: <code className="adm-code">{o.code}</code></p>}
                  {o.note && <p style={{ whiteSpace: 'pre-line' }}>Your note: {o.note}</p>}
                  <p><code className="adm-code">{o.reference}</code></p>
                  {delivering === o.reference && (
                    <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                      <label htmlFor={`note-${o.reference}`} className="adm-label">Message to the buyer (shown on their dashboard)</label>
                      <textarea id={`note-${o.reference}`} className="adm-input adm-textarea" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Your plan is active on the email you used. Check your inbox for the invite." maxLength={1000} />
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn btn-ink btn-sm-adm" disabled={busy === o.reference} onClick={() => act(o.reference, { action: 'deliver', note })}><Check size={14} /> Mark delivered</button>
                        <button type="button" className="btn btn-ghost-adm btn-sm-adm" onClick={() => setDelivering(null)}>Cancel</button>
                      </div>
                    </div>
                  )}
                </div>
                {o.status !== 'delivered' && delivering !== o.reference && (
                  <div className="adm-row-actions">
                    {o.delivery === 'spyda_code' && (
                      <button type="button" className="btn btn-outline btn-sm-adm" disabled={busy === o.reference} onClick={() => act(o.reference, { action: 'retry' })}>
                        <RefreshCw size={14} /> Retry code
                      </button>
                    )}
                    <button type="button" className="btn btn-pink btn-sm-adm" onClick={() => { setDelivering(o.reference); setNote(o.note ?? ''); }}>Deliver</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
