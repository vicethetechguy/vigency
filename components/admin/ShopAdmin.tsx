"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { EyeOff, ImagePlus, KeyRound, Package, Pencil, Plus, RefreshCw, Send, Star, Trash2, Upload, X } from 'lucide-react';
import { formatPrice } from '@/lib/bootcamp-format';
import { CATEGORY_LABEL, MAX_SPYDA_CREDITS, MAX_SPYDA_USES, PRODUCT_CATEGORIES, SPYDA_CREDIT_KINDS, SPYDA_CREDIT_SUGGESTIONS, SPYDA_KIND_HINT, SPYDA_KIND_LABEL, SPYDA_USE_SUGGESTIONS, type Product, type ProductCategory, type SpydaCreditKind } from '@/lib/product-types';
import { SpydaCard } from '@/components/vx/SpydaCard';
import { productImageUrl } from '@/lib/product-media';
import { ACCEPTED_IMAGE, resizeImage } from '@/lib/resize-image';

type Form = {
  category: ProductCategory;
  title: string;
  summary: string;
  description: string;
  price: string;
  originalPrice: string;
  delivery: 'download' | 'manual';
  deliveryUrl: string;
  creditAmount: string;
  creditKind: SpydaCreditKind;
  uses: string[];
  deliveryNote: string;
  featured: boolean;
  published: boolean;
  soldOut: boolean;
  image?: string | null;
};

const empty = (category: ProductCategory = 'spyda'): Form => ({
  category,
  title: '',
  summary: '',
  description: '',
  price: '',
  originalPrice: '',
  delivery: category === 'prompts' ? 'download' : 'manual',
  deliveryUrl: '',
  creditAmount: '1000',
  creditKind: 'ai',
  uses: [],
  deliveryNote: '',
  featured: false,
  // Spyda cards start hidden: generate codes first, then post to the shop.
  published: category !== 'spyda',
  soldOut: false,
});

const EASE = [0.22, 1, 0.36, 1] as const;

export function ShopAdmin({ password }: { password: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState<{ id?: string; current?: Product } | null>(null);
  const [form, setForm] = useState<Form>(empty());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null);
  /** Codes ready to sell on the Spyda card being edited (null until loaded). */
  const [codeCount, setCodeCount] = useState<number | null>(null);
  const auth = { 'x-admin-password': password };

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/admin/products', { headers: { 'x-admin-password': password } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load products.');
      setProducts(data.products || []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load products.');
    } finally {
      setLoading(false);
    }
  }, [password]);

  useEffect(() => {
    load();
  }, [load]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const open = (next: { id?: string; current?: Product }, state: Form) => {
    setEditing(next);
    setCodeCount(null);
    setForm(state);
    setFormError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const edit = (p: Product) =>
    open(
      { id: p.id, current: p },
      {
        category: p.category,
        title: p.title,
        summary: p.summary,
        description: p.description,
        price: String(p.price),
        originalPrice: p.originalPrice ? String(p.originalPrice) : '',
        delivery: p.delivery === 'download' ? 'download' : 'manual',
        deliveryUrl: p.deliveryUrl ?? '',
        creditAmount: String(p.creditAmount ?? 1000),
        creditKind: p.creditKind ?? 'ai',
        uses: p.uses ?? [],
        deliveryNote: p.deliveryNote ?? '',
        featured: p.featured,
        published: p.published,
        soldOut: p.soldOut,
      }
    );

  const onPick = async (file?: File) => {
    if (!file) return;
    if (!ACCEPTED_IMAGE.test(file.type)) return setFormError('Pictures must be JPG, PNG or WebP.');
    try {
      set('image', await resizeImage(file, { maxSide: 1600, maxLength: 900_000 }));
      setFormError('');
    } catch {
      setFormError('That picture is too large. Try a smaller one.');
    }
  };

  const save = async (e?: React.FormEvent, publish?: boolean) => {
    e?.preventDefault();
    setSaving(true);
    setFormError('');
    const body = publish === undefined ? form : { ...form, published: publish };
    try {
      const res = await fetch(editing?.id ? `/api/admin/products/${editing.id}` : '/api/admin/products', {
        method: editing?.id ? 'PUT' : 'POST',
        headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save the product.');
      load();
      if (form.category === 'spyda' && !editing?.id) {
        // Stay on the new card so the admin can generate its codes, then post it.
        setEditing({ id: data.product.id, current: data.product });
        setNotice(`Spyda card created. Generate its codes below, then post it to the shop.`);
        return;
      }
      setNotice(body.published ? `"${form.title}" is live in the shop.` : `"${form.title}" is saved but hidden.`);
      setEditing(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save the product.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p: Product) => {
    setConfirm(null);
    const res = await fetch(`/api/admin/products/${p.id}`, { method: 'DELETE', headers: auth });
    const data = await res.json().catch(() => ({}));
    setNotice(res.ok ? `"${p.title}" deleted.` : data.error || 'Could not delete the product.');
    if (res.ok) load();
  };

  const preview = typeof form.image === 'string' ? form.image : form.image === null ? null : editing?.current?.hasImage ? productImageUrl(editing.current) : null;
  const delivery = form.category === 'spyda' ? 'spyda_code' : form.delivery;

  return (
    <div className="adm-stack">
      <div className="adm-head">
        <div>
          <span className="eyebrow eyebrow-pink">Content</span>
          <h1>Shop</h1>
          <p>Spyda codes, prompt systems and digital tools. AI Skills in the shop come from your Courses automatically.</p>
        </div>
        <div className="adm-head-actions">
          <button type="button" onClick={load} className="round-btn" aria-label="Refresh"><RefreshCw size={16} className={loading ? 'spin' : undefined} /></button>
          {!editing && <button type="button" onClick={() => open({}, empty())} className="btn btn-pink"><Plus size={16} /> Add product</button>}
        </div>
      </div>

      {notice && (
        <div role="status" className="adm-notice">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} aria-label="Dismiss"><X size={16} /></button>
        </div>
      )}

      <AnimatePresence initial={false}>
        {editing && (
          <motion.form onSubmit={save} className="panel adm-form" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.35, ease: EASE }}>
            <div className="panel-head">
              <h2>{editing.id ? 'Edit product' : 'Add a product'}</h2>
              <button type="button" onClick={() => setEditing(null)} className="round-btn" aria-label="Close form"><X size={16} /></button>
            </div>
            <div className="adm-form-grid">
              <div className="adm-fields">
                <fieldset className="adm-field adm-full">
                  <legend className="adm-label">Category</legend>
                  <div className="adm-seg">
                    {PRODUCT_CATEGORIES.map((c) => (
                      <label key={c} className={form.category === c ? 'is-active' : undefined}>
                        <input type="radio" name="category" className="sr-only" checked={form.category === c} onChange={() => setForm((f) => ({ ...f, category: c, delivery: c === 'prompts' ? 'download' : f.delivery }))} />
                        {CATEGORY_LABEL[c]}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="adm-field adm-full">
                  <label htmlFor="pr-title" className="adm-label">Name</label>
                  <input id="pr-title" className="adm-input" value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={90} required placeholder={form.category === 'spyda' ? '1,000 Spyda credits' : form.category === 'prompts' ? 'Flyer prompt system' : 'Tool name and plan'} />
                </div>
                <div className="adm-field adm-full">
                  <label htmlFor="pr-summary" className="adm-label">One-line summary</label>
                  <input id="pr-summary" className="adm-input" value={form.summary} onChange={(e) => set('summary', e.target.value)} maxLength={160} />
                </div>
                <div className="adm-field adm-full">
                  <label htmlFor="pr-desc" className="adm-label">Details (optional)</label>
                  <textarea id="pr-desc" className="adm-input adm-textarea" value={form.description} onChange={(e) => set('description', e.target.value)} maxLength={1500} placeholder="What's included, how long it lasts, anything buyers should know." />
                </div>
                <div className="adm-field">
                  <label htmlFor="pr-price" className="adm-label">Price (₦)</label>
                  <input id="pr-price" type="number" min={100} step={1} inputMode="numeric" className="adm-input" value={form.price} onChange={(e) => set('price', e.target.value)} required />
                </div>
                <div className="adm-field">
                  <label htmlFor="pr-orig" className="adm-label">Original price (₦, optional)</label>
                  <input id="pr-orig" type="number" min={0} step={1} inputMode="numeric" className="adm-input" value={form.originalPrice} onChange={(e) => set('originalPrice', e.target.value)} />
                </div>

                {form.category === 'spyda' ? (
                  <div className="adm-field adm-full">
                    <label htmlFor="pr-credits" className="adm-label">Spyda credits on each card</label>
                    <input id="pr-credits" type="number" min={1} max={MAX_SPYDA_CREDITS} step={1} inputMode="numeric" className="adm-input" value={form.creditAmount} onChange={(e) => set('creditAmount', e.target.value)} required />
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {SPYDA_CREDIT_SUGGESTIONS.map((n) => (
                        <button key={n} type="button" className={`btn btn-sm-adm ${Number(form.creditAmount) === n ? 'btn-ink' : 'btn-outline'}`} onClick={() => set('creditAmount', String(n))}>{n.toLocaleString()}</button>
                      ))}
                    </div>
                    <p className="adm-hint">Each code you generate loads exactly this many credits in Spyda. To sell a different amount, create another card.</p>
                    <fieldset className="adm-field" style={{ marginTop: 6 }}>
                      <legend className="adm-label">What kind of credits</legend>
                      <div className="adm-seg">
                        {SPYDA_CREDIT_KINDS.map((k) => (
                          <label key={k} className={form.creditKind === k ? 'is-active' : undefined}>
                            <input type="radio" name="creditKind" className="sr-only" checked={form.creditKind === k} onChange={() => set('creditKind', k)} />
                            {SPYDA_KIND_LABEL[k]}
                          </label>
                        ))}
                      </div>
                      <p className="adm-hint">{SPYDA_KIND_HINT[form.creditKind]}</p>
                    </fieldset>
                    <UsesPicker kind={form.creditKind} value={form.uses} onChange={(v) => set('uses', v)} />
                    <ol className="adm-steps" aria-label="Steps to sell a Spyda card">
                      <li className={editing.id ? 'is-done' : 'is-current'}>Create the card</li>
                      <li className={!editing.id ? '' : (codeCount ?? 0) > 0 ? 'is-done' : 'is-current'}>Generate its Spyda codes</li>
                      <li className={form.published ? 'is-done' : editing.id && (codeCount ?? 0) > 0 ? 'is-current' : ''}>Post it to the shop</li>
                    </ol>
                    {editing.id && <SpydaCodes productId={editing.id} password={password} onCount={setCodeCount} />}
                  </div>
                ) : (
                  <fieldset className="adm-field adm-full">
                    <legend className="adm-label">How buyers get it</legend>
                    <div className="adm-seg">
                      <label className={form.delivery === 'download' ? 'is-active' : undefined}>
                        <input type="radio" name="delivery" className="sr-only" checked={form.delivery === 'download'} onChange={() => set('delivery', 'download')} />
                        Download link (instant)
                      </label>
                      <label className={form.delivery === 'manual' ? 'is-active' : undefined}>
                        <input type="radio" name="delivery" className="sr-only" checked={form.delivery === 'manual'} onChange={() => set('delivery', 'manual')} />
                        I deliver it (Orders tab)
                      </label>
                    </div>
                  </fieldset>
                )}

                {delivery === 'download' && (
                  <div className="adm-field adm-full">
                    <label htmlFor="pr-url" className="adm-label">Private download link</label>
                    <input id="pr-url" type="url" className="adm-input" value={form.deliveryUrl} onChange={(e) => set('deliveryUrl', e.target.value)} placeholder="https://drive.google.com/…" required />
                    <p className="adm-hint">Only buyers see this, on their dashboard after paying.</p>
                  </div>
                )}

                <div className="adm-field adm-full">
                  <label htmlFor="pr-note" className="adm-label">Delivery message shown before buying (optional)</label>
                  <input id="pr-note" className="adm-input" value={form.deliveryNote} onChange={(e) => set('deliveryNote', e.target.value)} maxLength={160} placeholder={delivery === 'manual' ? 'Activated on your email within 24 hours' : 'Leave empty for the default message'} />
                </div>

                <div className="adm-field adm-toggles adm-full">
                  {([['featured', 'Feature it first'], ['published', 'Show in the shop'], ['soldOut', 'Sold out']] as const).filter(([k]) => !(form.category === 'spyda' && k === 'published')).map(([k, label]) => (
                    <label key={k} className="adm-switch">
                      <input type="checkbox" checked={form[k]} onChange={(e) => set(k, e.target.checked)} />
                      <span className="adm-switch-track" aria-hidden="true"><span /></span>
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {form.category === 'spyda' ? (
                <div className="adm-field">
                  <span className="adm-label">How it looks in the shop</span>
                  <SpydaCard credits={Math.max(0, Math.round(Number(form.creditAmount) || 0))} kind={form.creditKind} />
                </div>
              ) : (
              <div className="adm-field">
                <span className="adm-label">Picture (optional)</span>
                <label htmlFor="pr-image" className={`adm-drop adm-drop-wide${preview ? ' has-image' : ''}`}>
                  {preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={preview} alt="Preview" />
                  ) : (
                    <span className="adm-drop-empty"><span className="spark"><Upload size={18} /></span><strong>Upload a picture</strong><span>Without one, a brand-colour tile is shown.</span></span>
                  )}
                </label>
                <input id="pr-image" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { onPick(e.target.files?.[0]); e.target.value = ''; }} />
                {preview && (
                  <div className="adm-drop-actions">
                    <label htmlFor="pr-image" className="btn btn-outline btn-sm-adm"><ImagePlus size={14} /> Replace</label>
                    <button type="button" className="btn btn-ghost-adm btn-sm-adm" onClick={() => set('image', null)}>Remove</button>
                  </div>
                )}
              </div>
              )}
            </div>
            <div className="adm-form-foot">
              {formError && <p role="alert" className="form-error">{formError}</p>}
              <button type="button" onClick={() => setEditing(null)} className="btn btn-ghost-adm">Cancel</button>
              {form.category === 'spyda' ? (
                <>
                  <button type="submit" disabled={saving} className="btn btn-outline">{saving ? 'Saving…' : editing.id ? 'Save card' : 'Create card'}</button>
                  {editing.id && (
                    <button
                      type="button"
                      disabled={saving || (!form.published && !codeCount)}
                      className="btn btn-ink"
                      onClick={() => save(undefined, !form.published)}
                      title={!form.published && !codeCount ? 'Generate the Spyda codes first' : undefined}
                    >
                      <Send size={14} /> {form.published ? 'Remove from shop' : 'Post to shop'}
                    </button>
                  )}
                  {editing.id && !form.published && !codeCount && <span className="adm-hint">Generate codes first to post this card.</span>}
                </>
              ) : (
                <button type="submit" disabled={saving} className="btn btn-ink">{saving ? 'Saving…' : editing.id ? 'Save changes' : 'Add to shop'}</button>
              )}
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="panel">
        {loadError ? (
          <p className="adm-pad form-error">{loadError}</p>
        ) : !loading && products.length === 0 ? (
          <div className="adm-empty">
            <span className="spark"><Package size={18} /></span>
            <h2>No products yet</h2>
            <p>Add a Spyda code, prompt system or digital tool and it appears in the shop.</p>
          </div>
        ) : (
          <ul className="adm-rows">
            {products.map((p) => (
              <li key={p.id} className="adm-row">
                <div className="adm-row-main">
                  <div className="adm-row-thumb">
                    {p.hasImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={productImageUrl(p)} alt="" />
                    ) : (
                      <Package size={20} />
                    )}
                  </div>
                  <div className="adm-row-text">
                    <div className="adm-row-title">
                      <strong>{p.title}</strong>
                      <span className="adm-badge is-full">{CATEGORY_LABEL[p.category]}</span>
                      {p.featured && <span className="adm-badge is-open"><Star size={11} fill="currentColor" /> Featured</span>}
                      {!p.published && <span className="adm-badge is-draft"><EyeOff size={11} /> Hidden</span>}
                      {p.soldOut && <span className="adm-badge is-closing">Sold out</span>}
                    </div>
                    <p>
                      {formatPrice(p.price)} ·{' '}
                      {p.delivery === 'spyda_code' ? `Spyda card · ${p.creditAmount?.toLocaleString()} ${p.creditKind === 'download' ? 'download credits' : 'AI credits'}` : p.delivery === 'download' ? 'Download link, instant' : 'You deliver it'}
                    </p>
                  </div>
                </div>
                <div className="adm-row-actions">
                  {confirm === p.id ? (
                    <>
                      <span className="adm-confirm">Delete this product?</span>
                      <button type="button" className="btn btn-pink btn-sm-adm" onClick={() => remove(p)}>Delete</button>
                      <button type="button" className="btn btn-ghost-adm btn-sm-adm" onClick={() => setConfirm(null)}>Keep</button>
                    </>
                  ) : (
                    <>
                      <button type="button" className="btn btn-outline btn-sm-adm" onClick={() => edit(p)}><Pencil size={14} /> Edit</button>
                      <button type="button" className="round-btn round-sm is-danger" onClick={() => setConfirm(p.id)} aria-label={`Delete ${p.title}`}><Trash2 size={14} /></button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** Generated codes for one Spyda card: generate more, see what's left and what sold. */
const CODE_CHUNK = 25; // per request; matches MAX_CODES_PER_BATCH in lib/spyda-stock.ts
const MAX_CODES_PER_RUN = 1000;

function SpydaCodes({ productId, password, onCount }: { productId: string; password: string; onCount: (n: number) => void }) {
  const [stock, setStock] = useState<{ available: string[]; sold: string[] } | null>(null);
  const [count, setCount] = useState('5');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const stopRef = useRef(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/products/${productId}/codes`, { headers: { 'x-admin-password': password }, cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      setStock(data);
      onCount(data.available.length);
    }
  }, [productId, password, onCount]);

  useEffect(() => {
    load();
  }, [load]);

  // Any amount: requests go back to back in small chunks so none of them times out.
  const generate = async () => {
    const total = Math.round(Number(count));
    if (!(total >= 1 && total <= MAX_CODES_PER_RUN)) {
      setMessage({ kind: 'error', text: `Enter between 1 and ${MAX_CODES_PER_RUN.toLocaleString()} codes.` });
      return;
    }
    setBusy(true);
    setMessage(null);
    stopRef.current = false;
    let made = 0;
    let failed = 0;
    setProgress({ done: 0, total });
    try {
      while (made < total && !stopRef.current) {
        const res = await fetch(`/api/admin/products/${productId}/codes`, {
          method: 'POST',
          headers: { 'x-admin-password': password, 'Content-Type': 'application/json' },
          body: JSON.stringify({ count: Math.min(CODE_CHUNK, total - made) }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not generate codes.');
        made += data.codes.length;
        failed += data.failed || 0;
        setStock({ available: data.available, sold: data.sold });
        onCount(data.available.length);
        setProgress({ done: made, total });
        // Spyda is refusing some: stop rather than loop forever.
        if (data.codes.length === 0) break;
        if (failed > total) break;
      }
      setMessage({
        kind: made >= total ? 'ok' : 'error',
        text:
          made >= total
            ? `${made.toLocaleString()} new code${made === 1 ? '' : 's'} generated.`
            : `${made.toLocaleString()} of ${total.toLocaleString()} codes generated${stopRef.current ? ' (stopped)' : ''}. Press Generate again for the rest.`,
      });
    } catch (err) {
      const why = err instanceof Error ? err.message : 'Could not generate codes.';
      setMessage({ kind: 'error', text: made ? `${made.toLocaleString()} of ${total.toLocaleString()} codes generated, then it stopped: ${why}` : why });
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const mask = (c: string) => (c.length > 6 ? `${c.slice(0, 6)}${'•'.repeat(Math.max(4, c.length - 6))}` : c);

  return (
    <div className="panel" style={{ marginTop: 10, padding: 16, display: 'grid', gap: 12, background: 'var(--paper)' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><KeyRound size={16} /> Codes for this card</strong>
        <span className="muted" style={{ fontSize: 13 }}>
          {stock ? `${stock.available.length} ready to sell · ${stock.sold.length} sold` : 'Loading…'}
        </span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <label htmlFor="gen-count" className="sr-only">How many codes</label>
        <input id="gen-count" type="number" min={1} max={MAX_CODES_PER_RUN} inputMode="numeric" className="adm-input" style={{ width: 110 }} value={count} onChange={(e) => setCount(e.target.value)} disabled={busy} />
        <button type="button" className="btn btn-pink btn-sm-adm" disabled={busy} onClick={generate}>
          {busy ? <RefreshCw size={14} className="spin" /> : <KeyRound size={14} />} {busy ? 'Generating…' : 'Generate codes'}
        </button>
        {busy && <button type="button" className="btn btn-ghost-adm btn-sm-adm" onClick={() => { stopRef.current = true; }}>Stop</button>}
        <span className="adm-hint">Spyda creates real codes; each sale hands out one. Any amount up to {MAX_CODES_PER_RUN.toLocaleString()}.</span>
      </div>
      {progress && (
        <div className="adm-progress" role="progressbar" aria-label="Generating codes" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done}>
          <div className="adm-progress-bar"><span style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }} /></div>
          <span>{progress.done.toLocaleString()} of {progress.total.toLocaleString()} codes</span>
        </div>
      )}
      {message && <p className={message.kind === 'ok' ? 'adm-hint' : 'form-error'} role="status" style={message.kind === 'ok' ? { color: '#1fa463', fontWeight: 600 } : undefined}>{message.text}</p>}
      {stock && stock.available.length > 0 && (
        <ul style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: 0, padding: 0, listStyle: 'none' }} aria-label="Codes ready to sell">
          {stock.available.slice(0, 30).map((c) => <li key={c}><code className="adm-code">{mask(c)}</code></li>)}
          {stock.available.length > 30 && <li className="muted" style={{ fontSize: 12 }}>+{stock.available.length - 30} more</li>}
        </ul>
      )}
    </div>
  );
}

/** "What can these credits do": tap quick picks or add your own. */
function UsesPicker({ kind, value, onChange }: { kind: SpydaCreditKind; value: string[]; onChange: (v: string[]) => void }) {
  const [custom, setCustom] = useState('');
  const toggle = (u: string) => onChange(value.includes(u) ? value.filter((x) => x !== u) : value.length >= MAX_SPYDA_USES ? value : [...value, u]);
  const add = () => {
    const u = custom.trim().slice(0, 60);
    if (u && !value.includes(u) && value.length < MAX_SPYDA_USES) onChange([...value, u]);
    setCustom('');
  };
  const options = [...new Set([...SPYDA_USE_SUGGESTIONS[kind], ...value])];
  return (
    <fieldset className="adm-field" style={{ marginTop: 6 }}>
      <legend className="adm-label">What buyers can do with these credits on Spyda</legend>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {options.map((u) => (
          <button key={u} type="button" aria-pressed={value.includes(u)} className={`btn btn-sm-adm ${value.includes(u) ? 'btn-ink' : 'btn-outline'}`} onClick={() => toggle(u)}>
            {value.includes(u) ? '✓ ' : '+ '}{u}
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        <label htmlFor="use-custom" className="sr-only">Add your own</label>
        <input id="use-custom" className="adm-input" value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} placeholder="Add your own, e.g. AI video ads" maxLength={60} />
        <button type="button" className="btn btn-outline btn-sm-adm" onClick={add}>Add</button>
      </div>
      <p className="adm-hint">Shown on the card's page in the shop. Pick up to {MAX_SPYDA_USES}.</p>
    </fieldset>
  );
}
