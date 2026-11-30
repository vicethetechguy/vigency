"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, ExternalLink, EyeOff, ImagePlus, Link2, Pencil, Play, Plus, RefreshCw, Star, Trash2, Upload, X } from 'lucide-react';
import type { Work, WorkKind } from '@/lib/works';
import { getSkill, SKILLS, type SkillSlug } from '@/lib/skills';
import { KIND_LABEL, workImageUrl } from '@/lib/work-media';
import { ACCEPTED_IMAGE, resizeImage } from '@/lib/resize-image';
import { SKILL_ICONS } from '@/components/skillIcons';

type FormState = {
  skill: SkillSlug;
  category: string;
  kind: WorkKind;
  title: string;
  description: string;
  credit: string;
  mediaUrl: string;
  process: string;
  tools: string;
  courseId: string;
  featured: boolean;
  published: boolean;
  /** data URL of a new picture, null to remove the current one, undefined to keep it */
  image?: string | null;
};

const emptyForm = (skill: SkillSlug): FormState => ({
  skill,
  category: getSkill(skill)!.items[0],
  kind: skill === 'video' ? 'video' : skill === 'ebooks' ? 'ebook' : 'image',
  title: '',
  description: '',
  credit: '',
  mediaUrl: '',
  process: '',
  tools: '',
  courseId: '',
  featured: false,
  published: true,
});

const KINDS: { value: WorkKind; label: string; icon: typeof Play }[] = [
  { value: 'image', label: 'Picture', icon: ImagePlus },
  { value: 'video', label: 'Video', icon: Play },
  { value: 'ebook', label: 'Ebook', icon: BookOpen },
  { value: 'link', label: 'Project link', icon: Link2 },
];

const LINK_COPY: Record<WorkKind, { label: string; hint: string; placeholder: string }> = {
  image: { label: 'Link (optional)', hint: 'For example the motion version on YouTube, or the live web page.', placeholder: 'https://…' },
  video: { label: 'Video link', hint: 'YouTube, Vimeo, Google Drive (shared as "Anyone with the link") or a direct .mp4 link. It plays on the page.', placeholder: 'https://youtube.com/watch?v=…' },
  ebook: { label: 'Ebook link (optional)', hint: 'The PDF, or the page where people can buy or download it.', placeholder: 'https://…' },
  link: { label: 'Project link', hint: 'The live website, app store page, dapp or a walkthrough video.', placeholder: 'https://…' },
};

const MAX_WORK_IMAGE = 900_000;

export function WorksAdmin({ password }: { password: string }) {
  const [works, setWorks] = useState<Work[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [filter, setFilter] = useState<SkillSlug | 'all'>('all');
  const [editing, setEditing] = useState<{ id?: string; current?: Work } | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm('graphics'));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [courses, setCourses] = useState<{ id: string; title: string; skill?: SkillSlug }[]>([]);

  useEffect(() => {
    fetch('/api/admin/bootcamps', { headers: { 'x-admin-password': password } })
      .then((r) => (r.ok ? r.json() : { bootcamps: [] }))
      .then((d) => setCourses(d.bootcamps || []))
      .catch(() => null);
  }, [password]);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/admin/works', { headers: { 'x-admin-password': password } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load works.');
      setWorks(data.works || []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load works.');
    } finally {
      setLoading(false);
    }
  }, [password]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  const counts = useMemo(() => {
    const c: Partial<Record<SkillSlug, number>> = {};
    for (const w of works) c[w.skill] = (c[w.skill] ?? 0) + 1;
    return c;
  }, [works]);
  const shown = filter === 'all' ? works : works.filter((w) => w.skill === filter);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setSkill = (skill: SkillSlug) =>
    setForm((f) => ({ ...f, skill, category: getSkill(skill)!.items.includes(f.category) ? f.category : getSkill(skill)!.items[0] }));

  const openForm = (next: { id?: string; current?: Work }, state: FormState) => {
    setEditing(next);
    setForm(state);
    setFormError('');
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const startCreate = () => openForm({}, emptyForm(filter === 'all' ? 'graphics' : filter));

  const startEdit = (w: Work) =>
    openForm(
      { id: w.id, current: w },
      {
        skill: w.skill,
        category: w.category,
        kind: w.kind,
        title: w.title,
        description: w.description,
        credit: w.credit ?? '',
        mediaUrl: w.mediaUrl ?? '',
        process: w.process ?? '',
        tools: w.tools ?? '',
        courseId: w.courseId ?? '',
        featured: w.featured,
        published: w.published,
      }
    );

  const closeForm = () => {
    setEditing(null);
    setFormError('');
  };

  const onPickImage = async (file?: File) => {
    if (!file) return;
    if (!ACCEPTED_IMAGE.test(file.type)) {
      setFormError('Pictures must be JPG, PNG or WebP.');
      return;
    }
    try {
      set('image', await resizeImage(file, { maxSide: 1800, maxLength: MAX_WORK_IMAGE }));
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
      const res = await fetch(editing?.id ? `/api/admin/works/${editing.id}` : '/api/admin/works', {
        method: editing?.id ? 'PUT' : 'POST',
        headers: { 'x-admin-password': password, 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save the work.');
      const skill = getSkill(form.skill)!;
      setNotice(
        form.published
          ? `"${form.title}" is live on the ${skill.title} page${form.featured ? ' and in its featured swipe rail' : ''}.`
          : `"${form.title}" is saved but hidden from the website.`
      );
      closeForm();
      load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save the work.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (w: Work) => {
    setConfirmDelete(null);
    const res = await fetch(`/api/admin/works/${w.id}`, { method: 'DELETE', headers: { 'x-admin-password': password } });
    if (res.ok) {
      setNotice(`"${w.title}" deleted.`);
      if (editing?.id === w.id) closeForm();
      load();
    } else {
      setNotice('Could not delete the work. Try again.');
    }
  };

  const previewImage =
    typeof form.image === 'string'
      ? form.image
      : form.image === null
        ? null
        : editing?.current?.hasImage
          ? workImageUrl(editing.current)
          : null;
  const skill = getSkill(form.skill)!;
  const link = LINK_COPY[form.kind];

  return (
    <div className="adm-stack">
      <div className="adm-head">
        <div>
          <span className="eyebrow eyebrow-pink">Content</span>
          <h1>Works</h1>
          <p>Flyers, videos, ebooks, automations and apps shown on each skill page. Featured works appear in the swipe rail at the top.</p>
        </div>
        <div className="adm-head-actions">
          <button type="button" onClick={load} className="round-btn" aria-label="Refresh">
            <RefreshCw size={16} className={loading ? 'spin' : undefined} />
          </button>
          {!editing && (
            <button type="button" onClick={startCreate} className="btn btn-pink">
              <Plus size={16} /> Add work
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

      <div className="adm-tabs" role="group" aria-label="Filter works by skill">
        {(['all', ...SKILLS.map((s) => s.slug)] as const).map((slug) => {
          const label = slug === 'all' ? 'All' : getSkill(slug)!.title;
          const count = slug === 'all' ? works.length : counts[slug] ?? 0;
          return (
            <button key={slug} type="button" className={filter === slug ? 'is-active' : undefined} aria-pressed={filter === slug} onClick={() => setFilter(slug)}>
              {filter === slug && <motion.span layoutId="works-tab" className="adm-tab-pill" transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} />}
              <span className="adm-tab-label">{label}</span>
              <span className="adm-tab-count">{count}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence initial={false}>
        {editing && (
          <motion.form
            ref={formRef}
            onSubmit={save}
            className="panel adm-form"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="panel-head">
              <h2>{editing.id ? 'Edit work' : 'Add a work'}</h2>
              <button type="button" onClick={closeForm} className="round-btn" aria-label="Close form"><X size={16} /></button>
            </div>

            <div className="adm-form-grid">
              <div className="adm-fields">
                <fieldset className="adm-field adm-full">
                  <legend className="adm-label">Skill</legend>
                  <div className="adm-skill-pick">
                    {SKILLS.map((s) => {
                      const Icon = SKILL_ICONS[s.slug];
                      return (
                        <label key={s.slug} className={`adm-skill-opt${form.skill === s.slug ? ' is-active' : ''}`}>
                          <input type="radio" name="skill" value={s.slug} checked={form.skill === s.slug} onChange={() => setSkill(s.slug)} className="sr-only" />
                          <Icon size={18} aria-hidden="true" />
                          <span>{s.title}</span>
                        </label>
                      );
                    })}
                  </div>
                  <p className="adm-hint">{skill.uploadHint}</p>
                </fieldset>

                <div className="adm-field">
                  <label htmlFor="w-category" className="adm-label">Category</label>
                  <select id="w-category" className="adm-input" value={form.category} onChange={(e) => set('category', e.target.value)}>
                    {skill.items.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <fieldset className="adm-field">
                  <legend className="adm-label">Type</legend>
                  <div className="adm-seg">
                    {KINDS.map((k) => (
                      <label key={k.value} className={form.kind === k.value ? 'is-active' : undefined}>
                        <input type="radio" name="kind" value={k.value} checked={form.kind === k.value} onChange={() => set('kind', k.value)} className="sr-only" />
                        <k.icon size={14} aria-hidden="true" /> {k.label}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="adm-field adm-full">
                  <label htmlFor="w-title" className="adm-label">Title</label>
                  <input id="w-title" className="adm-input" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Gexipay launch flyer" maxLength={90} required />
                </div>

                <div className="adm-field adm-full">
                  <label htmlFor="w-desc" className="adm-label">Description (optional)</label>
                  <textarea id="w-desc" className="adm-input adm-textarea" value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="What it is, which AI tools made it and how long it took." maxLength={400} />
                  <p className="adm-hint">{400 - form.description.length} characters left.</p>
                </div>

                <div className="adm-field adm-full">
                  <label htmlFor="w-url" className="adm-label">{link.label}</label>
                  <input id="w-url" type="url" className="adm-input" value={form.mediaUrl} onChange={(e) => set('mediaUrl', e.target.value)} placeholder={link.placeholder} required={form.kind === 'video' || form.kind === 'link'} />
                  <p className="adm-hint">{link.hint}</p>
                </div>

                <div className="adm-field adm-full">
                  <label htmlFor="w-process" className="adm-label">How it was done</label>
                  <textarea id="w-process" className="adm-input adm-textarea" value={form.process} onChange={(e) => set('process', e.target.value)} placeholder={'Wrote the brief and brand colours into the prompt system\nGenerated 4 layouts and picked the strongest\nFixed the text and exported for Instagram'} maxLength={2000} />
                  <p className="adm-hint">One step per line. Shown as numbered steps on the project page.</p>
                </div>

                <div className="adm-field">
                  <label htmlFor="w-tools" className="adm-label">AI tools used (optional)</label>
                  <input id="w-tools" className="adm-input" value={form.tools} onChange={(e) => set('tools', e.target.value)} placeholder="ChatGPT, Midjourney, Canva" maxLength={200} />
                  <p className="adm-hint">Separate with commas.</p>
                </div>

                <div className="adm-field">
                  <label htmlFor="w-course" className="adm-label">Course it sells</label>
                  <select id="w-course" className="adm-input" value={form.courseId} onChange={(e) => set('courseId', e.target.value)}>
                    <option value="">Automatic: an open {skill.title.toLowerCase()} course</option>
                    {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </select>
                  <p className="adm-hint">The &ldquo;Get course&rdquo; button on this project.</p>
                </div>

                <div className="adm-field">
                  <label htmlFor="w-credit" className="adm-label">Made by (optional)</label>
                  <input id="w-credit" className="adm-input" value={form.credit} onChange={(e) => set('credit', e.target.value)} placeholder="Learner's name" maxLength={60} />
                </div>

                <div className="adm-field adm-toggles">
                  <label className="adm-switch">
                    <input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} />
                    <span className="adm-switch-track" aria-hidden="true"><span /></span>
                    <span>Featured in the swipe rail</span>
                  </label>
                  <label className="adm-switch">
                    <input type="checkbox" checked={form.published} onChange={(e) => set('published', e.target.checked)} />
                    <span className="adm-switch-track" aria-hidden="true"><span /></span>
                    <span>Show on the website</span>
                  </label>
                </div>
              </div>

              <div className="adm-field">
                <span className="adm-label">
                  {form.kind === 'ebook' ? 'Ebook cover' : form.kind === 'video' ? 'Thumbnail (optional)' : form.kind === 'link' ? 'Screenshot (optional)' : 'Picture'}
                </span>
                <label
                  htmlFor="w-image"
                  className={`adm-drop${dragOver ? ' is-over' : ''}${previewImage ? ' has-image' : ''}`}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => { e.preventDefault(); setDragOver(false); onPickImage(e.dataTransfer.files?.[0]); }}
                >
                  {previewImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={previewImage} alt="Preview" />
                  ) : (
                    <span className="adm-drop-empty">
                      <span className="spark"><Upload size={18} /></span>
                      <strong>Drop a picture here</strong>
                      <span>or click to choose. JPG, PNG or WebP, shrunk automatically.</span>
                    </span>
                  )}
                </label>
                <input id="w-image" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { onPickImage(e.target.files?.[0]); e.target.value = ''; }} />
                {previewImage && (
                  <div className="adm-drop-actions">
                    <label htmlFor="w-image" className="btn btn-outline btn-sm-adm"><ImagePlus size={14} /> Replace</label>
                    <button type="button" className="btn btn-ghost-adm btn-sm-adm" onClick={() => set('image', null)}>Remove</button>
                  </div>
                )}
              </div>
            </div>

            <div className="adm-form-foot">
              {formError && <p role="alert" className="form-error">{formError}</p>}
              <button type="button" onClick={closeForm} className="btn btn-ghost-adm">Cancel</button>
              <button type="submit" disabled={saving} className="btn btn-ink">
                {saving ? 'Saving…' : editing.id ? 'Save changes' : form.published ? 'Publish work' : 'Save hidden'}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {loadError ? (
        <div className="panel adm-empty"><p className="form-error">{loadError}</p></div>
      ) : !loading && shown.length === 0 ? (
        <div className="panel adm-empty">
          <span className="spark"><ImagePlus size={18} /></span>
          <h2>{filter === 'all' ? 'No works yet' : `No ${getSkill(filter)!.title.toLowerCase()} works yet`}</h2>
          <p>Add a flyer, video, ebook, automation or app and it appears on its skill page straight away.</p>
          {!editing && <button type="button" onClick={startCreate} className="btn btn-pink"><Plus size={16} /> Add work</button>}
        </div>
      ) : (
        <ul className="adm-work-grid">
          {shown.map((w) => {
            const s = getSkill(w.skill)!;
            const Icon = SKILL_ICONS[w.skill];
            return (
              <motion.li key={w.id} layout className="adm-work" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <div className="adm-work-media">
                  {w.hasImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={workImageUrl(w)} alt="" loading="lazy" />
                  ) : (
                    <span className={`adm-work-blank tile-${s.tone}`}><Icon size={24} /></span>
                  )}
                  <div className="adm-work-flags">
                    {w.featured && <span className="adm-flag is-pink" title="Featured"><Star size={12} fill="currentColor" /> Featured</span>}
                    {!w.published && <span className="adm-flag" title="Hidden"><EyeOff size={12} /> Hidden</span>}
                  </div>
                </div>
                <div className="adm-work-body">
                  <span className="eyebrow">{s.title} &middot; {w.category} &middot; {KIND_LABEL[w.kind]}</span>
                  <strong>{w.title}</strong>
                  {confirmDelete === w.id ? (
                    <div className="adm-work-actions">
                      <span className="adm-confirm">Delete this work?</span>
                      <button type="button" onClick={() => remove(w)} className="btn btn-pink btn-sm-adm">Delete</button>
                      <button type="button" onClick={() => setConfirmDelete(null)} className="btn btn-ghost-adm btn-sm-adm">Keep</button>
                    </div>
                  ) : (
                    <div className="adm-work-actions">
                      <button type="button" onClick={() => startEdit(w)} className="btn btn-outline btn-sm-adm"><Pencil size={14} /> Edit</button>
                      <a href={`/skills/${w.skill}`} target="_blank" rel="noopener noreferrer" className="round-btn round-sm" aria-label={`View the ${s.title} page`}><ExternalLink size={14} /></a>
                      <button type="button" onClick={() => setConfirmDelete(w.id)} className="round-btn round-sm is-danger" aria-label={`Delete ${w.title}`}><Trash2 size={14} /></button>
                    </div>
                  )}
                </div>
              </motion.li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
