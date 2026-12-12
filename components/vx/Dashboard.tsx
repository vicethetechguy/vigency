"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronDown, Copy, GraduationCap, RefreshCw, ShoppingBag, Sparkles, Ticket } from "lucide-react";
import { CATEGORY_LABEL, type Delivery, type ProductCategory } from "@/lib/product-types";
import { StripeLink } from "@/components/StripeTransition";
import { SKILL_ICONS } from "@/components/skillIcons";
import { formatPrice, formatStartDate } from "@/lib/bootcamp-format";
import { getSkill, type SkillSlug } from "@/lib/skills";
import { Avatar, COMMUNITY_URL, external, Shell } from "./Chrome";
import { ScratchCode } from "./SpydaCard";

const EASE = [0.22, 1, 0.36, 1] as const;
const DAY = 86_400_000;

export type DashboardCourse = {
  bootcampId: string;
  title: string;
  summary: string;
  startDate: string;
  duration: string;
  schedule: string;
  format: string;
  skill?: SkillSlug;
  waitingRoomUrl: string | null;
  amountNGN: number;
  paidAt: number;
  reference: string;
  coupon: string | null;
};

export type DashboardOrder = {
  reference: string;
  productTitle: string;
  category: ProductCategory;
  delivery: Delivery;
  amountNGN: number;
  paidAt: number;
  status: "processing" | "delivered";
  code: string | null;
  credits: number;
  creditKind: "ai" | "download";
  downloadUrl: string | null;
  note: string | null;
  coupon: string | null;
  /** The code has been redeemed in Spyda. */
  spydaUsed: boolean;
  spydaUsedAt: string | null;
};

/** Class start in Lagos time (classes start 9am WAT). */
const startTime = (date: string) => (date ? Date.parse(`${date}T09:00:00+01:00`) : NaN);
const dayKey = (t: number) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });

function startsIn(date: string, now: number) {
  const t = startTime(date);
  if (Number.isNaN(t)) return null;
  const ms = t - now;
  if (ms <= 0) return "Started";
  const days = Math.floor(ms / DAY);
  if (days >= 1) return `Starts in ${days}d`;
  const hours = Math.max(1, Math.floor(ms / 3_600_000));
  return `Starts in ${hours}h`;
}

/** "now" only on the client, so the server and browser render the same first frame. */
function useNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function greeting(now: number | null) {
  if (now === null) return "Welcome back";
  const h = Number(new Date(now).toLocaleString("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Lagos" }));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/* ------------------------------------------------------------------ pieces */

function Ring({ value, children }: { value: number; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="vx-ring">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r={r} className="vx-ring-track" />
        <motion.circle
          cx="60"
          cy="60"
          r={r}
          className="vx-ring-bar"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.min(1, Math.max(0.02, value))) }}
          transition={reduce ? { duration: 0 } : { duration: 1.4, ease: EASE, delay: 0.3 }}
        />
      </svg>
      <div className="vx-ring-center">{children}</div>
    </div>
  );
}

function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="vx-code-box">
      <code>{code}</code>
      <button
        type="button"
        className="vx-btn vx-btn-sm"
        onClick={() => navigator.clipboard.writeText(code).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); })}
      >
        {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />} {copied ? "Copied" : "Copy code"}
      </button>
    </div>
  );
}

function CourseTicket({ c, now, index }: { c: DashboardCourse; now: number | null; index: number }) {
  const [open, setOpen] = useState(index === 0);
  const skill = c.skill ? getSkill(c.skill) : undefined;
  const Icon = c.skill ? SKILL_ICONS[c.skill] : CalendarDays;
  const when = now === null ? null : startsIn(c.startDate, now);
  const detailsId = `steps-${c.bootcampId}`;

  return (
    <motion.article
      className="vx-ticket-wrap"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: EASE, delay: 0.1 + index * 0.07 }}
      aria-labelledby={`course-${c.bootcampId}`}
    >
      <div className="vx-ticket">
        <div className="vx-ticket-top">
          <div className="vx-ticket-tags">
            {when && <span className="vx-tag is-ink"><span className="vx-tag-dot" aria-hidden="true" /> {when}</span>}
            {skill && <span className="vx-tag is-soft"><Icon size={13} aria-hidden="true" /> {skill.title}</span>}
          </div>
          <h3 id={`course-${c.bootcampId}`}>{c.title}</h3>
          <p className="vx-ticket-meta">
            <CalendarDays size={15} aria-hidden="true" />
            {c.startDate ? formatStartDate(c.startDate) : "Date coming soon"}
            {c.format ? ` · ${c.format}` : ""}
          </p>
        </div>
        <div className="vx-ticket-cut" aria-hidden="true" />
        <div className="vx-ticket-bottom">
          <div>
            <strong className="vx-ticket-price">{c.coupon ? "Redeemed" : formatPrice(c.amountNGN)}</strong>
            <small>{[c.duration, c.schedule].filter(Boolean).join(" · ") || "Paid · enrolled"}</small>
          </div>
          {c.waitingRoomUrl ? (
            <a href={c.waitingRoomUrl} {...external} className="vx-pill-btn">Join room <ArrowUpRight size={16} aria-hidden="true" /></a>
          ) : (
            <a href={COMMUNITY_URL} {...external} className="vx-pill-btn">Community <ArrowUpRight size={16} aria-hidden="true" /></a>
          )}
        </div>
      </div>

      <div className="vx-steps-card">
        <button type="button" className="vx-steps-toggle" aria-expanded={open} aria-controls={detailsId} onClick={() => setOpen((o) => !o)}>
          <span>Your next steps</span>
          <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ type: "spring", stiffness: 400, damping: 28 }} aria-hidden="true"><ChevronDown size={18} /></motion.span>
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              id={detailsId}
              key="steps"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.35, ease: EASE }}
              style={{ overflow: "hidden" }}
            >
              <ol className="vx-next-steps">
                <li className={c.waitingRoomUrl ? "" : "is-wait"}>
                  <b>Join the waiting room</b>
                  <span>{c.waitingRoomUrl ? "Tutors post the class link, tools and schedule there." : "Opening soon. We’ll post the link here and message you."}</span>
                </li>
                <li>
                  <b>Create your Zero Club account</b>
                  <span>Use this same email so we can place you in your cohort. <a href="https://www.zeroclubs.xyz/signup" {...external}>Sign up</a></span>
                </li>
                <li>
                  <b>Turn up live</b>
                  <span>{c.startDate ? formatStartDate(c.startDate) : "On the start date"}, ready to make your first project.</span>
                </li>
              </ol>
              <p className="vx-ref">Reference {c.reference}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.article>
  );
}

function OrderCard({ o, index }: { o: DashboardOrder; index: number }) {
  const delivered = o.status === "delivered";
  const used = o.delivery === "spyda_code" && o.spydaUsed;
  return (
    <motion.article
      className={`vx-order${used ? " is-used" : ""}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE, delay: 0.1 + index * 0.06 }}
    >
      <div className="vx-order-top">
        {used ? (
          <span className="vx-tag is-used"><Check size={13} aria-hidden="true" /> Used in Spyda</span>
        ) : (
          <span className={`vx-tag ${delivered ? "is-ok" : "is-wait"}`}><span className="vx-tag-dot" aria-hidden="true" /> {delivered ? "Delivered" : "Processing"}</span>
        )}
        <span className="vx-tag is-soft">{CATEGORY_LABEL[o.category]}</span>
      </div>
      <h3>{o.productTitle}</h3>
      <p className="vx-order-meta">{o.coupon ? "Redeemed with a code" : formatPrice(o.amountNGN)} · {new Date(o.paidAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
      {used && o.code && (
        <div className="vx-used">
          <span className="vx-used-icon" aria-hidden="true"><Check size={18} /></span>
          <div>
            <b>{o.credits.toLocaleString()} {o.creditKind === "download" ? "download" : "AI"} credits added to Spyda</b>
            <span>
              {o.spydaUsedAt
                ? `Redeemed ${new Date(o.spydaUsedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}. `
                : ""}
              This code can’t be used again.
            </span>
            <s className="vx-used-code">{o.code}</s>
          </div>
        </div>
      )}
      {!used && o.code && o.delivery === "spyda_code" && <ScratchCode code={o.code} credits={o.credits} kind={o.creditKind} storageKey={`vg_scratched_${o.reference}`} />}
      {o.code && o.delivery !== "spyda_code" && <CopyCode code={o.code} />}
      {o.downloadUrl && (
        <a href={o.downloadUrl} {...external} className="vx-pill-btn is-block">Open your download <ArrowUpRight size={16} aria-hidden="true" /></a>
      )}
      {o.note && <p className="vx-order-note">{o.note}</p>}
      {!delivered && !o.note && (
        <p className="vx-muted" style={{ fontSize: 13.5 }}>
          {o.delivery === "spyda_code"
            ? "Your code is being generated. Refresh in a minute; if it doesn’t appear, message us with your reference."
            : "We’re preparing this for you. It usually takes under 24 hours; you’ll see the details here."}
        </p>
      )}
      <p className="vx-ref">Reference {o.reference}</p>
    </motion.article>
  );
}

function WeekStrip({ courses, now }: { courses: DashboardCourse[]; now: number }) {
  const classDays = new Map<string, number>();
  for (const c of courses) {
    const t = startTime(c.startDate);
    if (!Number.isNaN(t)) classDays.set(dayKey(t), (classDays.get(dayKey(t)) ?? 0) + 1);
  }
  const days = Array.from({ length: 7 }, (_, i) => now + i * DAY);
  return (
    <section className="vx-week" aria-labelledby="week-title">
      <div className="vx-row-head">
        <h2 id="week-title">This week</h2>
        <StripeLink href="/courses" className="vx-row-link"><CalendarDays size={15} aria-hidden="true" /> All courses</StripeLink>
      </div>
      <ol className="vx-week-days">
        {days.map((t, i) => {
          const key = dayKey(t);
          const count = classDays.get(key) ?? 0;
          const d = new Date(t);
          const label = i === 0 ? "Today" : d.toLocaleDateString("en-GB", { weekday: "short", timeZone: "Africa/Lagos" });
          return (
            <li key={key} className={`${i === 0 ? "is-today" : ""}${count ? " has-class" : ""}`} aria-label={`${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Lagos" })}${count ? `: ${count} class${count > 1 ? "es" : ""} start` : ""}`}>
              <span>{label}</span>
              <b>{d.toLocaleDateString("en-GB", { day: "numeric", timeZone: "Africa/Lagos" })}</b>
              <i>{count || "·"}</i>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/**
 * Shapes whatever is typed or pasted into VG-XXXX-XXXX, adding the dashes
 * itself. "3r62abcd", "vg3r62abcd" and "VG-3R62-ABCD" all become VG-3R62-ABCD.
 * While deleting, no dash is added at the end, so Backspace never gets stuck.
 */
function formatCoupon(value: string, deleting: boolean): string {
  let raw = value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!raw) return "";
  if (raw === "V") return "V";
  // Typed without the prefix: add it for them.
  raw = raw.startsWith("VG") ? raw.slice(2) : raw;
  const body = raw.slice(0, 8);
  let out = "VG-";
  if (!body) return deleting ? "VG" : out;
  out += body.slice(0, 4);
  if (body.length > 4) out += "-" + body.slice(4);
  else if (body.length === 4 && !deleting) out += "-";
  return out;
}

/** Codes bought from a Vigency admin (paid by transfer or cash) unlock a product or course here. */
function RedeemCard() {
  const router = useRouter();
  const params = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Arriving from "Redeem your code" on a payment sheet: jump here and focus the box.
  useEffect(() => {
    if (params.get("redeem")) {
      inputRef.current?.scrollIntoView({ block: "center" });
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [params]);

  const redeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/redeem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not redeem this code.");
      setMsg({
        ok: true,
        text:
          data.kind === "course"
            ? `You’re in! ${data.title} is now in your courses below.`
            : data.delivered
              ? `Done! ${data.title} is ready in your purchases below.`
              : `Done! We’re preparing ${data.title}; it will appear in your purchases below.`,
      });
      setCode("");
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Could not redeem this code." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="vx-redeem" aria-labelledby="redeem-title" id="redeem">
      <div className="vx-redeem-head">
        <span className="vx-redeem-icon" aria-hidden="true"><Ticket size={18} /></span>
        <div>
          <h2 id="redeem-title">Redeem a code</h2>
          <p>Bought from a Vigency admin? Enter your code to unlock it.</p>
        </div>
      </div>
      <form onSubmit={redeem} className="vx-redeem-form">
        <label htmlFor="redeem-code" className="vx-sr">Coupon code</label>
        <input
          ref={inputRef}
          id="redeem-code"
          value={code}
          onChange={(e) => {
            const deleting = ((e.nativeEvent as InputEvent).inputType ?? "").startsWith("delete");
            setCode(formatCoupon(e.target.value, deleting));
          }}
          inputMode="text"
          placeholder="VG-ABCD-EFGH"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
        />
        <button type="submit" className="vx-pill-btn" disabled={busy || !code.trim()}>
          {busy ? <RefreshCw size={16} className="spin" aria-hidden="true" /> : null}
          {busy ? "Checking…" : "Redeem"}
        </button>
      </form>
      <AnimatePresence>
        {msg && (
          <motion.p
            key={msg.text}
            className={msg.ok ? "vx-success" : "vx-error"}
            role={msg.ok ? "status" : "alert"}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {msg.text}
          </motion.p>
        )}
      </AnimatePresence>
    </section>
  );
}

/* ------------------------------------------------------------------ page */

type Filter = "all" | "courses" | "purchases";

export function Dashboard({
  user,
  courses,
  orders,
  notice,
}: {
  user: { name: string; email: string };
  courses: DashboardCourse[];
  orders: DashboardOrder[];
  notice: { kind: "success" | "error"; text: string } | null;
}) {
  const now = useNow();
  const [filter, setFilter] = useState<Filter>("all");
  const first = user.name.split(" ")[0] || "there";

  // Credits still waiting to be redeemed in Spyda.
  const credits = orders.filter((o) => o.delivery === "spyda_code" && o.status === "delivered" && !o.spydaUsed).reduce((n, o) => n + (o.credits || 0), 0);
  const next = useMemo(() => {
    if (now === null) return null;
    return courses
      .map((c) => ({ c, t: startTime(c.startDate) }))
      .filter((x) => !Number.isNaN(x.t) && x.t > now)
      .sort((a, b) => a.t - b.t)[0] ?? null;
  }, [courses, now]);

  // Ring: how far along the wait for the next class is; otherwise full when you own something.
  let ring = 0;
  let ringBig = "0";
  let ringSmall = "courses yet";
  if (next && now !== null) {
    const span = Math.max(DAY, next.t - next.c.paidAt);
    ring = 1 - (next.t - now) / span;
    const days = Math.ceil((next.t - now) / DAY);
    ringBig = days <= 1 ? "1" : String(days);
    ringSmall = days <= 1 ? "day to class" : "days to class";
  } else if (courses.length) {
    ring = 1;
    ringBig = String(courses.length);
    ringSmall = courses.length === 1 ? "course live" : "courses live";
  } else if (credits) {
    ring = 1;
    ringBig = credits.toLocaleString();
    ringSmall = "Spyda credits";
  }

  const filters: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "Everything", count: courses.length + orders.length },
    { id: "courses", label: "Courses", count: courses.length },
    { id: "purchases", label: "Purchases", count: orders.length },
  ];
  const showCourses = filter !== "purchases";
  const showOrders = filter !== "courses";
  const nothing = courses.length === 0 && orders.length === 0;

  return (
    <Shell>
      <div className="vx-wrap vx-app">
        {/* Greeting */}
        <motion.header className="vx-app-hello" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
          <Avatar seed={user.name} size="lg" />
          <div style={{ minWidth: 0 }}>
            <p className="vx-app-greet">{greeting(now)}</p>
            <p className="vx-app-name">{user.name}</p>
          </div>
        </motion.header>

        <motion.h1 className="vx-app-title" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE, delay: 0.05 }}>
          Learn with AI,<br /><em>earn faster.</em>
        </motion.h1>
        <p className="vx-app-sub">
          {nothing
            ? "Your courses and purchases will live here."
            : `${courses.length} course${courses.length === 1 ? "" : "s"} and ${orders.length} purchase${orders.length === 1 ? "" : "s"} in your account.`}
        </p>

        {notice && (
          <p className={notice.kind === "success" ? "vx-success" : "vx-error"} role={notice.kind === "success" ? "status" : "alert"}>
            {notice.text}
          </p>
        )}

        <div className="vx-app-grid">
          <div className="vx-app-side">
            {/* Stat card */}
            <motion.section
              className="vx-stat"
              aria-label="Your account at a glance"
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, ease: EASE, delay: 0.1 }}
            >
              <p className="vx-stat-title">{next ? "Next class" : "Your Vigency"}</p>
              <div className="vx-stat-body">
                <Ring value={ring}>
                  <b>{ringBig}</b>
                  <small>{ringSmall}</small>
                </Ring>
                <ul className="vx-stat-list">
                  <li><span aria-hidden="true"><GraduationCap size={16} /></span><div><b>{courses.length}</b><small>Courses</small></div></li>
                  <li><span aria-hidden="true"><ShoppingBag size={16} /></span><div><b>{orders.length}</b><small>Purchases</small></div></li>
                  <li><span aria-hidden="true"><Sparkles size={16} /></span><div><b>{credits.toLocaleString()}</b><small>Credits to use</small></div></li>
                </ul>
              </div>
              {next && <p className="vx-stat-foot">{next.c.title} · {formatStartDate(next.c.startDate)}</p>}
            </motion.section>

            <RedeemCard />
            {now !== null && <WeekStrip courses={courses} now={now} />}
          </div>

          <div className="vx-app-main">
            <div className="vx-row-head">
              <h2>My learning</h2>
              <StripeLink href="/explore" className="vx-row-link">Explore <ArrowRight size={15} aria-hidden="true" /></StripeLink>
            </div>
            <div className="vx-filter-pills" role="group" aria-label="Show">
              {filters.map((f) => (
                <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={filter === f.id ? "is-on" : undefined}>
                  {filter === f.id && <motion.span layoutId="vx-filter-on" className="vx-filter-on" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                  <i>{f.count}</i>
                  <span>{f.label}</span>
                </button>
              ))}
            </div>

            {nothing ? (
              <motion.div className="vx-app-empty" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE, delay: 0.15 }}>
                <span className="vx-app-empty-icon" aria-hidden="true"><GraduationCap size={26} /></span>
                <h3>No courses yet</h3>
                <p>Find a project you love on Explore, then tap Get course to learn exactly how it was made.</p>
                <div className="vx-app-empty-actions">
                  <StripeLink href="/explore" className="vx-pill-btn">Explore projects <ArrowRight size={16} aria-hidden="true" /></StripeLink>
                  <StripeLink href="/shop" className="vx-pill-btn is-light">Visit the shop</StripeLink>
                </div>
              </motion.div>
            ) : (
              <div className="vx-app-list">
                {showCourses && courses.map((c, i) => <CourseTicket key={c.bootcampId} c={c} now={now} index={i} />)}
                {showOrders && orders.map((o, i) => <OrderCard key={o.reference} o={o} index={i} />)}
                {filter === "courses" && courses.length === 0 && (
                  <div className="vx-app-empty is-small">
                    <p>No courses yet.</p>
                    <StripeLink href="/courses" className="vx-pill-btn">Browse courses <ArrowRight size={16} aria-hidden="true" /></StripeLink>
                  </div>
                )}
                {filter === "purchases" && orders.length === 0 && (
                  <div className="vx-app-empty is-small">
                    <p>No purchases yet.</p>
                    <StripeLink href="/shop" className="vx-pill-btn">Visit the shop <ArrowRight size={16} aria-hidden="true" /></StripeLink>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </Shell>
  );
}
