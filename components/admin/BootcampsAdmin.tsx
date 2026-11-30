"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CalendarDays, ExternalLink, ImagePlus, Pencil, Plus, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import type { Bootcamp, BootcampStatus } from '@/lib/bootcamps';
import { formatPrice, formatStartDate, hasStarted, imageUrl, STATUS_LABEL } from '@/lib/bootcamp-format';
import { ACCEPTED_IMAGE, resizeImage } from '@/lib/resize-image';
import { SKILLS, type SkillSlug } from '@/lib/skills';

type FormState = {
  title: string;
  summary: string;
  startDate: string;
  duration: string;
  schedule: string;
  format: string;
  price: string;
  originalPrice: string;
  registerUrl: string;
  waitingRoomUrl: string;
  skill: SkillSlug | '';
  status: BootcampStatus;
  /** data URL of a new picture, null to remove the current one, undefined to keep it */
  image?: string | null;
};

const EMPTY: FormState = {
  title: '',
  summary: '',
  startDate: '',
  duration: '',
  schedule: '',
  format: 'Live online on Zero Club',
  price: '',
  originalPrice: '',
  registerUrl: '',
  waitingRoomUrl: '',
  skill: '',
  status: 'open',
};

const STATUS_OPTIONS: { value: BootcampStatus; label: string }[] = [
  { value: 'open', label: 'Open for registration' },
  { value: 'closing', label: 'Closing soon' },
  { value: 'full', label: 'Fully booked' },
  { value: 'draft', label: 'Draft (hidden from the website)' },
];

const EASE = [0.22, 1, 0.36, 1] as const;

export function BootcampsAdmin({ password }: { password: string }) {
  const [bootcamps, setBootcamps] = useState<Bootcamp[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState<{ id?: string; current?: Bootcamp } | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const headers = { 'x-admin-password': password, 'Content-Type': 'application/json' };

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/admin/bootcamps', { headers: { 'x-admin-password': password } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load bootcamps.');
      setBootcamps(data.bootcamps || []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load bootcamps.');
    } finally {
      setLoading(false);
    }
  }, [password]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const startCreate = () => {
    setEditing({});
    setForm(EMPTY);
    setFormError('');
  };

  const startEdit = (b: Bootcamp) => {
    setEditing({ id: b.id, current: b });
    setForm({
      title: b.title,
      summary: b.summary,
      startDate: b.startDate,
      duration: b.duration,
      schedule: b.schedule,
      format: b.format,
      price: String(b.price),
      originalPrice: b.originalPrice ? String(b.originalPrice) : '',
      registerUrl: b.registerUrl ?? '',
      waitingRoomUrl: b.waitingRoomUrl ?? '',
      skill: b.skill ?? '',
      status: b.status,
    });
    setFormError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeForm = () => {
    setEditing(null);
    setFormError('');
  };

  const onPickImage = async (file?: File) => {
    if (!file) return;
    if (!ACCEPTED_IMAGE.test(file.type)) {
      setFormError('Cover image must be a JPG, PNG or WebP picture.');
      return;
    }
    try {
      set('image', await resizeImage(file, { maxSide: 1600, maxLength: 700_000 }));
      setFormError('');
    } catch {
      setFormError('That picture is too large to upload. Try a smaller one.');
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const res = await fetch(editing?.id ? `/api/admin/bootcamps/${editing.id}` : '/api/admin/bootcamps', {
        method: editing?.id ? 'PUT' : 'POST',
        headers,
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save the bootcamp.');
      setNotice(
        form.status === 'draft'
          ? `"${form.title}" saved as a draft. It won't show on the website until you change its status.`
          : `"${form.title}" is saved and showing on the landing page.`
      );
      closeForm();
      load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save the bootcamp.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (b: Bootcamp) => {
    setConfirmDelete(null);
    const res = await fetch(`/api/admin/bootcamps/${b.id}`, { method: 'DELETE', headers });
    if (res.ok) {
      setNotice(`"${b.title}" deleted.`);
      if (editing?.id === b.id) closeForm();
      load();
    } else {
      setNotice('Could not delete the bootcamp. Try again.');
    }
  };

  const previewImage =
    typeof form.image === 'string' ? form.image : form.image === null ? null : editing?.current?.hasImage ? imageUrl(editing.current) : null;

  return (
    <div className="adm-stack">
      <div className="adm-head">
        <div>
          <span className="eyebrow eyebrow-pink">Content</span>
          <h1>Courses</h1>
          <p>Courses people can buy. Everything except drafts shows on the site, soonest first.</p>
        </div>
        <div className="adm-head-actions">
          <button type="button" onClick={load} aria-label="Refresh" className="round-btn">
            <RefreshCw size={16} className={loading ? 'spin' : undefined} />
          </button>
          {!editing && (
            <button type="button" onClick={startCreate} className="btn btn-pink">
              <Plus size={16} /> Add bootcamp
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {notice && (
          <motion.div role="status" className="adm-notice" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice('')} aria-label="Dismiss"><X size={16} /></button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {editing && (
          <motion.form
            onSubmit={save}
            className="panel adm-form"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            <div className="panel-head">
              <h2>{editing.id ? 'Edit bootcamp' : 'Add a bootcamp'}</h2>
              <button type="button" onClick={closeForm} className="round-btn" aria-label="Close form"><X size={16} /></button>
            </div>

            <div className="adm-form-grid">
              <div className="adm-fields">
                <div className="adm-field adm-full">
                  <label htmlFor="bc-title" className="adm-label">Bootcamp name</label>
                  <input id="bc-title" className="adm-input" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="AI Graphics Bootcamp" maxLength={80} required />
                </div>
                <div className="adm-field adm-full">
                  <label htmlFor="bc-summary" className="adm-label">Short description</label>
                  <textarea id="bc-summary" className="adm-input adm-textarea" value={form.summary} onChange={(e) => set('summary', e.target.value)} placeholder="Design flyers, brand kits and web pages with one AI prompt system." maxLength={240} />
                  <p className="adm-hint">One or two sentences on what students will be able to do. {240 - form.summary.length} characters left.</p>
                </div>
                <div className="adm-field">
                  <label htmlFor="bc-start" className="adm-label">Start date</label>
                  <input id="bc-start" type="date" className="adm-input" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} required />
                </div>
                <div className="adm-field">
                  <label htmlFor="bc-duration" className="adm-label">Duration</label>
                  <input id="bc-duration" className="adm-input" value={form.duration} onChange={(e) => set('duration', e.target.value)} placeholder="2 days" maxLength={40} />
                </div>
                <div className="adm-field">
                  <label htmlFor="bc-schedule" className="adm-label">Class times</label>
                  <input id="bc-schedule" className="adm-input" value={form.schedule} onChange={(e) => set('schedule', e.target.value)} placeholder="Sat and Sun, 10am WAT" maxLength={80} />
                </div>
                <div className="adm-field">
                  <label htmlFor="bc-format" className="adm-label">Where it happens</label>
                  <input id="bc-format" className="adm-input" value={form.format} onChange={(e) => set('format', e.target.value)} placeholder="Live online on Zero Club" maxLength={60} />
                </div>
                <div className="adm-field">
                  <label htmlFor="bc-price" className="adm-label">Price (₦)</label>
                  <input id="bc-price" type="number" inputMode="numeric" min={0} step={1} className="adm-input" value={form.price} onChange={(e) => set('price', e.target.value)} placeholder="25000" required />
                  <p className="adm-hint">Enter 0 for a free bootcamp.</p>
                </div>
                <div className="adm-field">
                  <label htmlFor="bc-original" className="adm-label">Original price (₦, optional)</label>
                  <input id="bc-original" type="number" inputMode="numeric" min={0} step={1} className="adm-input" value={form.originalPrice} onChange={(e) => set('originalPrice', e.target.value)} placeholder="50000" />
                  <p className="adm-hint">Shown crossed out next to the price, for discounts.</p>
                </div>
                <div className="adm-field">
                  <label htmlFor="bc-skill" className="adm-label">Skill</label>
                  <select id="bc-skill" className="adm-input" value={form.skill} onChange={(e) => set('skill', e.target.value as SkillSlug | '')}>
                    <option value="">Not linked to a skill</option>
                    {SKILLS.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}
                  </select>
                  <p className="adm-hint">Projects in this skill show this course on their &ldquo;Get course&rdquo; button.</p>
                </div>
                <div className="adm-field">
                  <label htmlFor="bc-wait" className="adm-label">Waiting room link</label>
                  <input id="bc-wait" type="url" className="adm-input" value={form.waitingRoomUrl} onChange={(e) => set('waitingRoomUrl', e.target.value)} placeholder="https://chat.whatsapp.com/…" />
                  <p className="adm-hint">Only learners who paid see this, on their dashboard. A WhatsApp group or Zero Club room.</p>
                </div>
                <div className="adm-field adm-full">
                  <label htmlFor="bc-url" className="adm-label">Outside registration link (optional)</label>
                  <input id="bc-url" type="url" className="adm-input" value={form.registerUrl} onChange={(e) => set('registerUrl', e.target.value)} placeholder="https://…" />
                  <p className="adm-hint">Not needed any more: people pay on the site with Paystack. Keep an old Zero Form link here for reference if you like.</p>
                </div>
                <div className="adm-field adm-full">
                  <label htmlFor="bc-status" className="adm-label">Status</label>
                  <select id="bc-status" className="adm-input" value={form.status} onChange={(e) => set('status', e.target.value as BootcampStatus)}>
                    {STATUS_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="adm-field">
                <span className="adm-label">Cover image (optional)</span>
                <label htmlFor="bc-image" className={`adm-drop adm-drop-wide${previewImage ? ' has-image' : ''}`}>
                  {previewImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={previewImage} alt="Cover preview" />
                  ) : (
                    <span className="adm-drop-empty">
                      <span className="spark"><Upload size={18} /></span>
                      <strong>Upload a flyer or photo</strong>
                      <span>Landscape works best.</span>
                    </span>
                  )}
                </label>
                <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" id="bc-image" onChange={(e) => { onPickImage(e.target.files?.[0]); e.target.value = ''; }} />
                {previewImage && (
                  <div className="adm-drop-actions">
                    <label htmlFor="bc-image" className="btn btn-outline btn-sm-adm"><ImagePlus size={14} /> Replace</label>
                    <button type="button" onClick={() => set('image', null)} className="btn btn-ghost-adm btn-sm-adm">Remove</button>
                  </div>
                )}
                <p className="adm-hint">JPG, PNG or WebP. Large pictures are shrunk automatically.</p>
              </div>
            </div>

            <div className="adm-form-foot">
              {formError && <p role="alert" className="form-error">{formError}</p>}
              <button type="button" onClick={closeForm} className="btn btn-ghost-adm">Cancel</button>
              <button type="submit" disabled={saving} className="btn btn-ink">
                {saving ? 'Saving…' : editing.id ? 'Save changes' : form.status === 'draft' ? 'Save draft' : 'Publish bootcamp'}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="panel">
        {loadError ? (
          <p className="adm-pad form-error">{loadError}</p>
        ) : !loading && bootcamps.length === 0 ? (
          <div className="adm-empty">
            <span className="spark"><CalendarDays size={18} /></span>
            <h2>No bootcamps yet</h2>
            <p>Add your first bootcamp and it will appear on the landing page.</p>
            {!editing && (
              <button type="button" onClick={startCreate} className="btn btn-pink"><Plus size={16} /> Add bootcamp</button>
            )}
          </div>
        ) : (
          <ul className="adm-rows">
            {bootcamps.map((b) => {
              const started = hasStarted(b.startDate) && b.status !== 'draft';
              return (
                <li key={b.id} className="adm-row">
                  <div className="adm-row-main">
                    <div className="adm-row-thumb">
                      {b.hasImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={imageUrl(b)} alt="" />
                      ) : (
                        <CalendarDays size={20} />
                      )}
                    </div>
                    <div className="adm-row-text">
                      <div className="adm-row-title">
                        <strong>{b.title}</strong>
                        <span className={`adm-badge is-${b.status}`}>{STATUS_LABEL[b.status]}</span>
                      </div>
                      <p>
                        Starts {formatStartDate(b.startDate)}
                        {b.duration && ` · ${b.duration}`} · {formatPrice(b.price)}
                        {b.skill ? ` · ${SKILLS.find((s) => s.slug === b.skill)?.title}` : ''}
                      </p>
                      {!b.waitingRoomUrl && b.status !== 'draft' && (
                        <p className="adm-warn"><AlertTriangle size={14} /> No waiting room link yet. Paying learners will be pointed to the community instead.</p>
                      )}
                      {started && (
                        <p className="adm-warn">
                          <AlertTriangle size={14} /> Start date has passed. Update it, mark it fully booked or delete it.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="adm-row-actions">
                    {confirmDelete === b.id ? (
                      <>
                        <span className="adm-confirm">Delete this bootcamp?</span>
                        <button type="button" onClick={() => remove(b)} className="btn btn-pink btn-sm-adm">Delete</button>
                        <button type="button" onClick={() => setConfirmDelete(null)} className="btn btn-ghost-adm btn-sm-adm">Keep</button>
                      </>
                    ) : (
                      <>
                        {b.waitingRoomUrl && (
                          <a href={b.waitingRoomUrl} target="_blank" rel="noopener noreferrer" className="round-btn round-sm" aria-label={`Open the waiting room for ${b.title}`}>
                            <ExternalLink size={14} />
                          </a>
                        )}
                        <button type="button" onClick={() => startEdit(b)} className="btn btn-outline btn-sm-adm">
                          <Pencil size={14} /> Edit
                        </button>
                        <button type="button" onClick={() => setConfirmDelete(b.id)} className="round-btn round-sm is-danger" aria-label={`Delete ${b.title}`}>
                          <Trash2 size={14} />
                        </button>
                      </>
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
