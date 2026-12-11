"use client";

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight, Asterisk, Menu, PanelLeftClose, PanelLeftOpen, X, CalendarDays, CreditCard, Eye, EyeOff, FileText, Gift, GraduationCap, Images, Lock, MessageCircle, Package, ShoppingBag,
  LogOut, RefreshCw, Settings, Ticket, TrendingUp, Users,
} from 'lucide-react';
import { Logo } from '@/components/ui';
import { BootcampsAdmin } from '@/components/admin/BootcampsAdmin';
import { WorksAdmin } from '@/components/admin/WorksAdmin';
import { ReviewsAdmin } from '@/components/admin/ReviewsAdmin';
import { BlogAdmin } from '@/components/admin/BlogAdmin';
import { EnrollmentsAdmin } from '@/components/admin/EnrollmentsAdmin';
import { SystemCheck } from '@/components/admin/SystemCheck';
import { ShopAdmin } from '@/components/admin/ShopAdmin';
import { OrdersAdmin } from '@/components/admin/OrdersAdmin';
import { CouponsAdmin } from '@/components/admin/CouponsAdmin';

type Tab = 'works' | 'bootcamps' | 'shop' | 'blog' | 'reviews' | 'orders' | 'coupons' | 'enrollments' | 'payments' | 'referrals' | 'settings';

const NAV: { group: string; items: { id: Tab; label: string; icon: typeof Images }[] }[] = [
  {
    group: 'Content',
    items: [
      { id: 'works', label: 'Works', icon: Images },
      { id: 'bootcamps', label: 'Courses', icon: CalendarDays },
      { id: 'shop', label: 'Shop', icon: Package },
      { id: 'blog', label: 'Blog', icon: FileText },
      { id: 'reviews', label: 'Comments', icon: MessageCircle },
    ],
  },
  {
    group: 'Business',
    items: [
      { id: 'orders', label: 'Orders', icon: ShoppingBag },
      { id: 'coupons', label: 'Coupons', icon: Ticket },
      { id: 'enrollments', label: 'Enrolments', icon: GraduationCap },
      { id: 'payments', label: 'Spyda payments', icon: CreditCard },
      { id: 'referrals', label: 'Referrals', icon: Users },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;
const naira = (n: number) => `₦${Number(n || 0).toLocaleString()}`;

function Page({ id, children }: { id: string; children: ReactNode }) {
  return (
    <motion.div key={id} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.4, ease: EASE }}>
      {children}
    </motion.div>
  );
}

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [activeTab, setActiveTab] = useState<Tab>('works');
  const [navOpen, setNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setCollapsed(localStorage.getItem('adm_collapsed') === '1');
  }, []);
  const toggleCollapsed = () =>
    setCollapsed((c) => {
      localStorage.setItem('adm_collapsed', c ? '0' : '1');
      return !c;
    });
  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setNavOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [navOpen]);

  const [stats, setStats] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Check session storage on mount
  useEffect(() => {
    const savedPassword = sessionStorage.getItem('admin_password');
    if (savedPassword) {
      setPassword(savedPassword);
      setIsAuthenticated(true);
    }
  }, []);

  // Fetch data when authenticated or active tab changes
  useEffect(() => {
    if (!isAuthenticated) return;
    fetchData();

    // Auto-refresh payments every 30 seconds if on payments tab
    let interval: NodeJS.Timeout | undefined;
    if (activeTab === 'payments') interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, activeTab]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError('');
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        sessionStorage.setItem('admin_password', password);
        setIsAuthenticated(true);
      } else {
        setLoginError('That password is not right.');
      }
    } catch {
      setLoginError('Something went wrong. Try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('admin_password');
    setIsAuthenticated(false);
    setPassword('');
    setStats(null);
    setPayments([]);
    setReferrals([]);
  };

  const fetchData = async () => {
    if (activeTab !== 'payments' && activeTab !== 'referrals') return; // the other tabs load their own data
    setIsLoadingData(true);
    const headers = { 'x-admin-password': password };
    try {
      if (activeTab === 'payments') {
        const [statsRes, paymentsRes] = await Promise.all([
          fetch('/api/admin/stats', { headers }),
          fetch('/api/admin/payments', { headers }),
        ]);
        if (statsRes.ok) setStats(await statsRes.json());
        if (paymentsRes.ok) {
          const data = await paymentsRes.json();
          setPayments(Array.isArray(data) ? data : data.payments || []);
        }
      } else if (activeTab === 'referrals') {
        const referralsRes = await fetch('/api/admin/referrals', { headers });
        if (referralsRes.ok) {
          const data = await referralsRes.json();
          setReferrals(Array.isArray(data) ? data : data.leaderboard || data.referrals || []);
        }
      }
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setIsLoadingData(false);
    }
  };

  /* ------------------------------------------------------------ login */
  if (!isAuthenticated) {
    return (
      <div className="site adm adm-login">
        <motion.div className="card-ink adm-login-intro" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: EASE }}>
          <div className="logo-chip adm-logo"><Logo /></div>
          <span className="tag tag-dark">Admin</span>
          <h1>Run Vigency from <em>one place</em></h1>
          <p>Upload works, publish bootcamps and keep an eye on payments and referrals.</p>
          <span className="notch" aria-hidden="true"><span className="notch-btn"><Asterisk size={20} strokeWidth={2.5} /></span></span>
        </motion.div>

        <motion.form onSubmit={handleLogin} className="panel adm-login-form" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: EASE, delay: 0.08 }}>
          <span className="eyebrow eyebrow-pink">Sign in</span>
          <h2>Welcome back</h2>
          <p>Enter the admin password to open the dashboard.</p>
          <div className="adm-field">
            <label htmlFor="adm-pass" className="adm-label">Admin password</label>
            <div className="adm-pass">
              <Lock size={16} aria-hidden="true" />
              <input
                id="adm-pass"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="adm-input"
                autoComplete="current-password"
                required
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          {loginError && <p className="form-error" role="alert">{loginError}</p>}
          <button type="submit" disabled={isLoggingIn} className="btn btn-ink btn-block">
            {isLoggingIn ? <RefreshCw size={16} className="spin" /> : 'Open dashboard'}
          </button>
          <Link href="/" className="adm-back">Back to the website</Link>
        </motion.form>
      </div>
    );
  }

  /* ------------------------------------------------------------ tabs */
  const renderPayments = () => {
    const tiers = stats?.tierBreakdown || stats?.tierCounts || {};
    const cards = [
      { title: 'Total revenue', value: naira(stats?.totalRevenue), icon: TrendingUp, tone: 'pink' },
      { title: 'Payments', value: Number(stats?.totalPayments || 0).toLocaleString(), icon: CreditCard, tone: 'plum' },
      { title: 'Credits sold', value: Number(stats?.totalCredits ?? stats?.totalCreditsSold ?? 0).toLocaleString(), icon: Ticket, tone: 'gray' },
      {
        title: 'By tier',
        value: Object.keys(tiers).length ? Object.entries(tiers).map(([k, v]) => `${v} ${k}`).join(' · ') : '—',
        icon: Users,
        tone: 'ink',
      },
    ];
    return (
      <Page key="payments" id="payments">
        <div className="adm-stack">
          <div className="adm-head">
            <div>
              <span className="eyebrow eyebrow-pink">Business</span>
              <h1>Spyda payments</h1>
              <p>Refreshes every 30 seconds while this tab is open.</p>
            </div>
            <div className="adm-head-actions">
              <span className="adm-live"><i /> Live</span>
              <button type="button" onClick={fetchData} className="round-btn" aria-label="Refresh">
                <RefreshCw size={16} className={isLoadingData ? 'spin' : undefined} />
              </button>
            </div>
          </div>

          <div className="adm-stats">
            {cards.map((c, i) => (
              <motion.div key={c.title} className={`tile tile-${c.tone} adm-stat`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE, delay: i * 0.06 }}>
                <span className="adm-stat-icon"><c.icon size={16} /></span>
                <span className="skill-n">{c.title}</span>
                <strong>{c.value}</strong>
              </motion.div>
            ))}
          </div>

          <div className="panel">
            <div className="panel-head"><h2>Recent payments</h2></div>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Customer</th>
                    <th>Tier</th>
                    <th>Credits</th>
                    <th>Amount</th>
                    <th>Coupon</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="adm-table-empty">No payments yet. When someone completes checkout, their payment appears here.</td>
                    </tr>
                  ) : (
                    payments.map((p, i) => (
                      <tr key={p.reference || i}>
                        <td className="muted">{new Date(Number(p.timestamp || p.createdAt || Date.now())).toLocaleString()}</td>
                        <td>
                          <strong>{p.fullName || p.name || 'Anonymous'}</strong>
                          <span className="muted block">{p.email || p.whatsapp}</span>
                        </td>
                        <td><span className={`adm-badge ${String(p.tier).toLowerCase() === 'studio' ? 'is-open' : 'is-full'}`}>{p.tier || 'Unknown'}</span></td>
                        <td>{p.credits || 0}</td>
                        <td><strong>{naira(p.amountNGN ?? p.amount)}</strong></td>
                        <td>{p.couponCode ? <code className="adm-code">{p.couponCode}</code> : <span className="muted">—</span>}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Page>
    );
  };

  const renderReferrals = () => (
    <Page key="referrals" id="referrals">
      <div className="adm-stack">
        <div className="adm-head">
          <div>
            <span className="eyebrow eyebrow-pink">Business</span>
            <h1>Referrals</h1>
            <p>Ten referrals unlock a 1,000 credit bonus.</p>
          </div>
          <div className="adm-head-actions">
            <button type="button" onClick={fetchData} className="round-btn" aria-label="Refresh">
              <RefreshCw size={16} className={isLoadingData ? 'spin' : undefined} />
            </button>
          </div>
        </div>

        <div className="panel">
          <div className="panel-head"><h2>Leaderboard</h2></div>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>WhatsApp number</th>
                  <th>Referrals</th>
                  <th className="w-third">Progress to 10</th>
                  <th>Reward</th>
                </tr>
              </thead>
              <tbody>
                {referrals.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="adm-table-empty">No referrals yet.</td>
                  </tr>
                ) : (
                  referrals.map((r, i) => {
                    const count = Number(r.count ?? r.referralCount ?? 0);
                    const progress = Math.min((count / 10) * 100, 100);
                    const earned = r.earned ?? count >= 10;
                    return (
                      <tr key={r.whatsapp || i}>
                        <td className="muted">#{i + 1}</td>
                        <td><strong>{r.whatsapp}</strong></td>
                        <td><strong className="adm-big">{count}</strong></td>
                        <td>
                          <div className="adm-progress"><span style={{ width: `${progress}%` }} /></div>
                        </td>
                        <td>
                          {earned ? (
                            <span className="adm-badge is-open"><Gift size={12} /> Earned</span>
                          ) : (
                            <span className="adm-badge is-full">Pending</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Page>
  );

  const renderSettings = () => (
    <Page key="settings" id="settings">
      <div className="adm-stack">
        <div className="adm-head">
          <div>
            <span className="eyebrow eyebrow-pink">Business</span>
            <h1>Settings</h1>
            <p>Read-only. To change these, update the environment variables with your hosting provider and redeploy.</p>
          </div>
        </div>
        <SystemCheck password={password} />
        <div className="adm-settings">
          <div className="panel adm-pad">
            <span className="eyebrow">Admin contact</span>
            <h2>Admin WhatsApp number</h2>
            <p className="muted">Receives payment proofs and notifications.</p>
            <code className="adm-code adm-code-lg">+234 ••• ••• ••••</code>
          </div>
          <div className="panel adm-pad">
            <span className="eyebrow">Tiers</span>
            <ul className="adm-tiers">
              {[
                { name: 'Starter', price: '₦10,000', credits: 50, tone: 'gray' },
                { name: 'Creator', price: '₦20,000', credits: 150, tone: 'plum' },
                { name: 'Studio', price: '₦50,000', credits: 500, tone: 'pink' },
              ].map((t) => (
                <li key={t.name} className={`tile tile-${t.tone}`}>
                  <strong>{t.name}</strong>
                  <span>{t.price}</span>
                  <span className="adm-tier-credits"><Ticket size={14} /> {t.credits} credits</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Page>
  );

  /* ------------------------------------------------------------ shell */
  return (
    <div className={`site adm adm-shell${collapsed ? ' is-collapsed' : ''}${navOpen ? ' is-nav-open' : ''}`}>
      {/* Phones: slim top bar with a menu button that slides the sidebar in */}
      <header className="adm-topbar card-ink">
        <Link href="/" className="logo-chip adm-logo" aria-label="Vigency website"><Logo /></Link>
        <span className="adm-topbar-title">{NAV.flatMap((g) => g.items).find((i) => i.id === activeTab)?.label}</span>
        <button type="button" className="adm-menu-btn" onClick={() => setNavOpen(true)} aria-label="Open admin menu" aria-expanded={navOpen} aria-controls="adm-sidebar">
          <Menu size={20} />
        </button>
      </header>
      <AnimatePresence>
        {navOpen && <motion.div className="adm-backdrop" onClick={() => setNavOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />}
      </AnimatePresence>

      <aside id="adm-sidebar" className="adm-side card-ink" aria-label="Admin sidebar">
        <div className="adm-side-head">
          <Link href="/" className="logo-chip adm-logo" aria-label="Vigency website"><Logo /></Link>
          <button type="button" className="adm-close-btn" onClick={() => setNavOpen(false)} aria-label="Close admin menu"><X size={18} /></button>
        </div>
        <div className="adm-side-me">
          <span className="adm-side-avatar" aria-hidden="true">🦊</span>
          <span className="adm-side-me-text"><strong>Vigency Admin</strong><span>Signed in</span></span>
        </div>
        <nav className="adm-nav" aria-label="Admin">
          {NAV.map((g) => (
            <div key={g.group} className="adm-nav-group">
              <span className="eyebrow">{g.group}</span>
              {g.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setNavOpen(false);
                  }}
                  className={activeTab === item.id ? 'is-active' : undefined}
                  aria-current={activeTab === item.id ? 'page' : undefined}
                  title={collapsed ? item.label : undefined}
                >
                  {activeTab === item.id && <motion.span layoutId="adm-nav-pill" className="adm-nav-pill" transition={{ duration: 0.4, ease: EASE }} />}
                  <item.icon size={18} aria-hidden="true" />
                  <span className="adm-nav-label">{item.label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="adm-side-foot">
          <a href="/" target="_blank" rel="noopener noreferrer" className="adm-side-link" title={collapsed ? 'View website' : undefined}>
            <ArrowUpRight size={16} /> <span className="adm-nav-label">View website</span>
          </a>
          <button type="button" onClick={handleLogout} className="adm-side-link" title={collapsed ? 'Sign out' : undefined}>
            <LogOut size={16} /> <span className="adm-nav-label">Sign out</span>
          </button>
          <button type="button" onClick={toggleCollapsed} className="adm-side-link adm-collapse-btn" aria-pressed={collapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />} <span className="adm-nav-label">Collapse</span>
          </button>
        </div>
      </aside>

      <main className="adm-main">
        <AnimatePresence mode="wait">
          {activeTab === 'works' && (
            <Page key="works" id="works"><WorksAdmin password={password} /></Page>
          )}
          {activeTab === 'bootcamps' && (
            <Page key="bootcamps" id="bootcamps"><BootcampsAdmin password={password} /></Page>
          )}
          {activeTab === 'shop' && (
            <Page key="shop" id="shop"><ShopAdmin password={password} /></Page>
          )}
          {activeTab === 'orders' && (
            <Page key="orders" id="orders"><OrdersAdmin password={password} /></Page>
          )}
          {activeTab === 'coupons' && (
            <Page key="coupons" id="coupons"><CouponsAdmin password={password} /></Page>
          )}
          {activeTab === 'blog' && (
            <Page key="blog" id="blog"><BlogAdmin password={password} /></Page>
          )}
          {activeTab === 'reviews' && (
            <Page key="reviews" id="reviews"><ReviewsAdmin password={password} /></Page>
          )}
          {activeTab === 'enrollments' && (
            <Page key="enrollments" id="enrollments"><EnrollmentsAdmin password={password} /></Page>
          )}
          {activeTab === 'payments' && renderPayments()}
          {activeTab === 'referrals' && renderReferrals()}
          {activeTab === 'settings' && renderSettings()}
        </AnimatePresence>
      </main>
    </div>
  );
}
