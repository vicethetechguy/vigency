"use client";

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

type Row = { reference: string; name: string; email: string; courseTitle: string; amountNGN: number; paidAt: number };

/** Everyone who has bought a course on the site. */
export function EnrollmentsAdmin({ password }: { password: string }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/enrollments', { headers: { 'x-admin-password': password } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load enrolments.');
      setRows(data.enrollments || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load enrolments.');
    } finally {
      setLoading(false);
    }
  }, [password]);

  useEffect(() => {
    load();
  }, [load]);

  const total = rows.reduce((s, r) => s + (r.amountNGN || 0), 0);

  return (
    <div className="adm-stack">
      <div className="adm-head">
        <div>
          <span className="eyebrow eyebrow-pink">Business</span>
          <h1>Enrolments</h1>
          <p>Learners who bought a course on the site. Each one sees the course and its waiting room on their dashboard.</p>
        </div>
        <div className="adm-head-actions">
          <button type="button" onClick={load} className="round-btn" aria-label="Refresh"><RefreshCw size={16} className={loading ? 'spin' : undefined} /></button>
        </div>
      </div>
      <div className="adm-stats">
        <div className="tile tile-pink adm-stat"><span className="skill-n">Enrolments</span><strong>{rows.length}</strong></div>
        <div className="tile tile-plum adm-stat"><span className="skill-n">Course revenue</span><strong>₦{total.toLocaleString()}</strong></div>
      </div>
      <div className="panel">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th>Paid</th><th>Learner</th><th>Course</th><th>Amount</th><th>Reference</th></tr>
            </thead>
            <tbody>
              {error ? (
                <tr><td colSpan={5} className="adm-table-empty form-error">{error}</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={5} className="adm-table-empty">No course purchases yet.</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.reference}>
                    <td className="muted">{new Date(r.paidAt).toLocaleString()}</td>
                    <td><strong>{r.name}</strong><span className="muted block">{r.email}</span></td>
                    <td>{r.courseTitle}</td>
                    <td><strong>{r.amountNGN ? `₦${r.amountNGN.toLocaleString()}` : 'Free'}</strong></td>
                    <td><code className="adm-code">{r.reference}</code></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
