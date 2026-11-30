"use client";

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, EyeOff, FileText, ImagePlus, Pencil, Plus, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import type { Post } from '@/lib/posts';
import { postImageUrl } from '@/lib/post-media';
import { ACCEPTED_IMAGE, resizeImage } from '@/lib/resize-image';

type FormState = { title: string; excerpt: string; body: string; author: string; published: boolean; image?: string | null };
const EMPTY: FormState = { title: '', excerpt: '', body: '', author: 'Vigency', published: true };
const EASE = [0.22, 1, 0.36, 1] as const;

export function BlogAdmin({ password }: { password: string }) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState<{ id?: string; current?: Post } | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null);
  const auth = { 'x-admin-password': password };

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/admin/posts', { headers: { 'x-admin-password': password } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load posts.');
      setPosts(data.posts || []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load posts.');
    } finally {
      setLoading(false);
    }
  }, [password]);

  useEffect(() => {
    load();
  }, [load]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  const open = (next: { id?: string; current?: Post }, state: FormState) => {
    setEditing(next);
    setForm(state);
    setFormError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onPick = async (file?: File) => {
    if (!file) return;
    if (!ACCEPTED_IMAGE.test(file.type)) return setFormError('Cover must be a JPG, PNG or WebP picture.');
    try {
      set('image', await resizeImage(file, { maxSide: 1800, maxLength: 900_000 }));
      setFormError('');
    } catch {
      setFormError('That picture is too large. Try a smaller one.');
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const res = await fetch(editing?.id ? `/api/admin/posts/${editing.id}` : '/api/admin/posts', {
        method: editing?.id ? 'PUT' : 'POST',
        headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save the post.');
      setNotice(form.published ? `"${form.title}" is live on the blog.` : `"${form.title}" is saved as a draft.`);
      setEditing(null);
      load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save the post.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p: Post) => {
    setConfirm(null);
    const res = await fetch(`/api/admin/posts/${p.id}`, { method: 'DELETE', headers: auth });
    setNotice(res.ok ? `"${p.title}" deleted.` : 'Could not delete the post.');
    if (res.ok) load();
  };

  const preview = typeof form.image === 'string' ? form.image : form.image === null ? null : editing?.current?.hasImage ? postImageUrl(editing.current) : null;

  return (
    <div className="adm-stack">
      <div className="adm-head">
        <div>
          <span className="eyebrow eyebrow-pink">Content</span>
          <h1>Blog</h1>
          <p>Guides and stories shown on the Blog page.</p>
        </div>
        <div className="adm-head-actions">
          <button type="button" onClick={load} className="round-btn" aria-label="Refresh"><RefreshCw size={16} className={loading ? 'spin' : undefined} /></button>
          {!editing && <button type="button" onClick={() => open({}, EMPTY)} className="btn btn-pink"><Plus size={16} /> New post</button>}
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
              <h2>{editing.id ? 'Edit post' : 'New post'}</h2>
              <button type="button" onClick={() => setEditing(null)} className="round-btn" aria-label="Close form"><X size={16} /></button>
            </div>
            <div className="adm-form-grid">
              <div className="adm-fields">
                <div className="adm-field adm-full">
                  <label htmlFor="p-title" className="adm-label">Title</label>
                  <input id="p-title" className="adm-input" value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={120} required />
                </div>
                <div className="adm-field adm-full">
                  <label htmlFor="p-excerpt" className="adm-label">Short summary</label>
                  <textarea id="p-excerpt" className="adm-input adm-textarea" style={{ minHeight: 70 }} value={form.excerpt} onChange={(e) => set('excerpt', e.target.value)} maxLength={280} />
                </div>
                <div className="adm-field adm-full">
                  <label htmlFor="p-body" className="adm-label">Post</label>
                  <textarea id="p-body" className="adm-input adm-textarea" style={{ minHeight: 280 }} value={form.body} onChange={(e) => set('body', e.target.value)} />
                  <p className="adm-hint">Leave a blank line between paragraphs. Start a line with &ldquo;## &rdquo; to make a heading.</p>
                </div>
                <div className="adm-field">
                  <label htmlFor="p-author" className="adm-label">Author</label>
                  <input id="p-author" className="adm-input" value={form.author} onChange={(e) => set('author', e.target.value)} maxLength={60} />
                </div>
                <div className="adm-field adm-toggles">
                  <label className="adm-switch">
                    <input type="checkbox" checked={form.published} onChange={(e) => set('published', e.target.checked)} />
                    <span className="adm-switch-track" aria-hidden="true"><span /></span>
                    <span>Published</span>
                  </label>
                </div>
              </div>
              <div className="adm-field">
                <span className="adm-label">Cover (optional)</span>
                <label htmlFor="p-image" className={`adm-drop adm-drop-wide${preview ? ' has-image' : ''}`}>
                  {preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={preview} alt="Cover preview" />
                  ) : (
                    <span className="adm-drop-empty"><span className="spark"><Upload size={18} /></span><strong>Upload a cover</strong></span>
                  )}
                </label>
                <input id="p-image" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { onPick(e.target.files?.[0]); e.target.value = ''; }} />
                {preview && (
                  <div className="adm-drop-actions">
                    <label htmlFor="p-image" className="btn btn-outline btn-sm-adm"><ImagePlus size={14} /> Replace</label>
                    <button type="button" className="btn btn-ghost-adm btn-sm-adm" onClick={() => set('image', null)}>Remove</button>
                  </div>
                )}
              </div>
            </div>
            <div className="adm-form-foot">
              {formError && <p role="alert" className="form-error">{formError}</p>}
              <button type="button" onClick={() => setEditing(null)} className="btn btn-ghost-adm">Cancel</button>
              <button type="submit" disabled={saving} className="btn btn-ink">{saving ? 'Saving…' : form.published ? 'Publish' : 'Save draft'}</button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="panel">
        {loadError ? (
          <p className="adm-pad form-error">{loadError}</p>
        ) : !loading && posts.length === 0 ? (
          <div className="adm-empty">
            <span className="spark"><FileText size={18} /></span>
            <h2>No posts yet</h2>
            <p>Write your first post and it appears on the Blog page.</p>
          </div>
        ) : (
          <ul className="adm-rows">
            {posts.map((p) => (
              <li key={p.id} className="adm-row">
                <div className="adm-row-main">
                  <div className="adm-row-thumb">
                    {p.hasImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={postImageUrl(p)} alt="" />
                    ) : (
                      <FileText size={20} />
                    )}
                  </div>
                  <div className="adm-row-text">
                    <div className="adm-row-title">
                      <strong>{p.title}</strong>
                      {!p.published && <span className="adm-badge is-draft"><EyeOff size={11} /> Draft</span>}
                    </div>
                    <p>{new Date(p.createdAt).toLocaleDateString('en-GB')} · {p.author}</p>
                  </div>
                </div>
                <div className="adm-row-actions">
                  {confirm === p.id ? (
                    <>
                      <span className="adm-confirm">Delete this post?</span>
                      <button type="button" className="btn btn-pink btn-sm-adm" onClick={() => remove(p)}>Delete</button>
                      <button type="button" className="btn btn-ghost-adm btn-sm-adm" onClick={() => setConfirm(null)}>Keep</button>
                    </>
                  ) : (
                    <>
                      {p.published && <a href={`/blog/${p.slug}`} target="_blank" rel="noopener noreferrer" className="round-btn round-sm" aria-label={`View ${p.title}`}><ExternalLink size={14} /></a>}
                      <button
                        type="button"
                        className="btn btn-outline btn-sm-adm"
                        onClick={() => open({ id: p.id, current: p }, { title: p.title, excerpt: p.excerpt, body: p.body, author: p.author, published: p.published })}
                      >
                        <Pencil size={14} /> Edit
                      </button>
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
