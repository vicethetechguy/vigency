"use client";

import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, MessageCircle, RefreshCw, Star, Trash2 } from 'lucide-react';
import { avatarFor } from '@/lib/avatars';

type AdminReview = { id: string; workId: string; workTitle: string; name: string; rating: number; text: string; updatedAt: number };

/** Ratings and comments people left on projects. Delete anything abusive or spammy. */
export function ReviewsAdmin({ password }: { password: string }) {
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/reviews', { headers: { 'x-admin-password': password } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load comments.');
      setReviews(data.reviews || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load comments.');
    } finally {
      setLoading(false);
    }
  }, [password]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (id: string) => {
    setConfirm(null);
    const res = await fetch(`/api/admin/reviews/${id}`, { method: 'DELETE', headers: { 'x-admin-password': password } });
    if (res.ok) setReviews((r) => r.filter((x) => x.id !== id));
  };

  return (
    <div className="adm-stack">
      <div className="adm-head">
        <div>
          <span className="eyebrow eyebrow-pink">Community</span>
          <h1>Comments</h1>
          <p>Ratings and comments people left on projects. They also appear on the Testimonials page.</p>
        </div>
        <div className="adm-head-actions">
          <button type="button" onClick={load} className="round-btn" aria-label="Refresh"><RefreshCw size={16} className={loading ? 'spin' : undefined} /></button>
        </div>
      </div>
      <div className="panel">
        {error ? (
          <p className="adm-pad form-error">{error}</p>
        ) : !loading && reviews.length === 0 ? (
          <div className="adm-empty">
            <span className="spark"><MessageCircle size={18} /></span>
            <h2>No comments yet</h2>
            <p>When people sign in and review a project, it shows up here.</p>
          </div>
        ) : (
          <ul className="adm-rows">
            {reviews.map((r) => {
              const a = avatarFor(r.name);
              return (
                <li key={r.id} className="adm-row">
                  <div className="adm-row-main">
                    <span className="adm-row-thumb" style={{ width: 48, height: 48, borderRadius: '50%', background: a.color, fontSize: 24 }} aria-hidden="true">{a.emoji}</span>
                    <div className="adm-row-text">
                      <div className="adm-row-title">
                        <strong>{r.name}</strong>
                        <span className="adm-badge is-closing"><Star size={11} fill="currentColor" /> {r.rating}</span>
                        <span className="muted" style={{ fontSize: 12 }}>on {r.workTitle} · {new Date(r.updatedAt).toLocaleDateString('en-GB')}</span>
                      </div>
                      <p style={{ color: 'var(--ink)', whiteSpace: 'pre-wrap' }}>{r.text}</p>
                    </div>
                  </div>
                  <div className="adm-row-actions">
                    {confirm === r.id ? (
                      <>
                        <span className="adm-confirm">Delete this comment?</span>
                        <button type="button" className="btn btn-pink btn-sm-adm" onClick={() => remove(r.id)}>Delete</button>
                        <button type="button" className="btn btn-ghost-adm btn-sm-adm" onClick={() => setConfirm(null)}>Keep</button>
                      </>
                    ) : (
                      <>
                        <a href={`/project/${r.workId}`} target="_blank" rel="noopener noreferrer" className="round-btn round-sm" aria-label="Open the project"><ExternalLink size={14} /></a>
                        <button type="button" className="round-btn round-sm is-danger" onClick={() => setConfirm(r.id)} aria-label={`Delete the comment by ${r.name}`}><Trash2 size={14} /></button>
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
