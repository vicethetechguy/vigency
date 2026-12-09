"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, CalendarDays, Check, Copy, LogOut } from "lucide-react";
import { CATEGORY_LABEL, type Delivery, type ProductCategory } from "@/lib/product-types";
import { StripeLink, useStripeNav } from "@/components/StripeTransition";
import { SKILL_ICONS } from "@/components/skillIcons";
import { formatPrice, formatStartDate } from "@/lib/bootcamp-format";
import { getSkill, type SkillSlug } from "@/lib/skills";
import { Avatar, COMMUNITY_URL, external, Shell } from "./Chrome";
import { getSupabase, supabaseConfigured } from "@/lib/supabase-client";
import { MiniCountdown } from "./Countdown";
import { ScratchCode } from "./SpydaCard";

const EASE = [0.22, 1, 0.36, 1] as const;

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
};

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

function OrderCard({ o }: { o: DashboardOrder }) {
  const delivered = o.status === "delivered";
  return (
    <article className="vx-order">
      <div className="vx-order-top">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <span className={`vx-status${delivered ? "" : " is-processing"}`}>{delivered ? "Delivered" : "Processing"}</span>
          <span className="vx-chip">{CATEGORY_LABEL[o.category]}</span>
        </div>
        <span className="vx-muted" style={{ fontSize: 12.5 }}>{new Date(o.paidAt).toLocaleDateString("en-GB")} · {formatPrice(o.amountNGN)}</span>
      </div>
      <h3>{o.productTitle}</h3>
      {o.code && o.delivery === "spyda_code" && <ScratchCode code={o.code} credits={o.credits} kind={o.creditKind} storageKey={`vg_scratched_${o.reference}`} />}
      {o.code && o.delivery !== "spyda_code" && <CopyCode code={o.code} />}
      {o.downloadUrl && (
        <a href={o.downloadUrl} {...external} className="vx-btn vx-btn-yellow">Open your download <ArrowUpRight size={16} aria-hidden="true" /></a>
      )}
      {o.note && <p className="vx-order-note">{o.note}</p>}
      {!delivered && !o.note && (
        <p className="vx-muted" style={{ fontSize: 13.5 }}>
          {o.delivery === "spyda_code"
            ? "Your code is being generated. Refresh in a minute; if it doesn’t appear, message us with your reference."
            : "We’re preparing this for you. It usually takes under 24 hours; you’ll see the details here."}
        </p>
      )}
      <p className="vx-muted" style={{ fontSize: 12 }}>Reference {o.reference}</p>
    </article>
  );
}

function WaitingRoom({ c }: { c: DashboardCourse }) {
  return (
    <div className="vx-wait">
      <div>
        <span className="vx-eyebrow" style={{ color: "var(--ink)" }}>Next step</span>
        <h3 style={{ marginTop: 6 }}>Join the waiting room</h3>
      </div>
      <ol>
        <li>Tap the button below to join this course&rsquo;s waiting room. Your tutors post the class link, the tools to install and the schedule there.</li>
        <li>Create a free Zero Club account with this same email, so we can place you in your cohort.</li>
        <li>Turn up live on {c.startDate ? formatStartDate(c.startDate) : "the start date"}, ready to make your first project.</li>
      </ol>
      {c.waitingRoomUrl ? (
        <a href={c.waitingRoomUrl} {...external} className="vx-btn vx-btn-block">
          Join the waiting room <ArrowUpRight size={18} aria-hidden="true" />
        </a>
      ) : (
        <>
          <p style={{ fontSize: 14, fontWeight: 600 }}>The waiting room opens soon. We&rsquo;ll post the link here and message you. Until then, say hello in the community.</p>
          <a href={COMMUNITY_URL} {...external} className="vx-btn vx-btn-block">Open the community <ArrowUpRight size={18} aria-hidden="true" /></a>
        </>
      )}
      <a href="https://www.zeroclubs.xyz/signup" {...external} style={{ fontSize: 13.5, fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 3, justifySelf: "center" }}>
        Create your Zero Club account
      </a>
    </div>
  );
}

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
  const go = useStripeNav();
  const signOut = async () => {
    await fetch("/api/auth/signout", { method: "POST" }).catch(() => null);
    if (supabaseConfigured()) await getSupabase().auth.signOut().catch(() => null);
    go("/");
  };

  return (
    <Shell>
      <div className="vx-wrap vx-dash">
        <motion.aside className="vx-dash-hello" initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: EASE }}>
          <Avatar seed={user.name} size="lg" />
          <span className="vx-eyebrow is-yellow">My dashboard</span>
          <h1>Hi, {user.name.split(" ")[0]}</h1>
          <p className="vx-muted" style={{ fontSize: 14 }}>{user.email}</p>
          <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
            <StripeLink href="/explore" className="vx-btn vx-btn-dark vx-btn-sm">Explore projects</StripeLink>
            <StripeLink href="/courses" className="vx-btn vx-btn-dark vx-btn-sm">Browse courses</StripeLink>
            <button type="button" onClick={signOut} className="vx-btn vx-btn-line vx-btn-sm"><LogOut size={15} aria-hidden="true" /> Sign out</button>
          </div>
        </motion.aside>

        <div style={{ display: "grid", gap: 16 }}>
          {notice && (
            <p className={notice.kind === "success" ? "vx-success" : "vx-error"} role={notice.kind === "success" ? "status" : "alert"}>
              {notice.text}
            </p>
          )}

          <h2 className="vx-h2" style={{ fontSize: "clamp(28px, 1rem + 2vw, 44px)" }}>My courses</h2>

          {courses.length === 0 ? (
            <div className="vx-empty" style={{ marginTop: 0 }}>
              <h2>No courses yet</h2>
              <p>Find a project you love on Explore, then tap Get course to learn how it was made.</p>
              <StripeLink href="/explore" className="vx-btn vx-btn-yellow">Explore projects <ArrowRight size={16} /></StripeLink>
            </div>
          ) : (
            courses.map((c, i) => {
              const skill = c.skill ? getSkill(c.skill) : undefined;
              const Icon = c.skill ? SKILL_ICONS[c.skill] : CalendarDays;
              return (
                <motion.article
                  key={c.bootcampId}
                  className="vx-enrolled"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: EASE, delay: 0.08 + i * 0.06 }}
                  aria-labelledby={`course-${c.bootcampId}`}
                >
                  <div className="vx-enrolled-top">
                    <div style={{ display: "grid", gap: 10 }}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                        <span className="vx-status">Enrolled</span>
                        {skill && <span className="vx-chip"><Icon size={13} aria-hidden="true" /> {skill.title}</span>}
                      </div>
                      <h2 id={`course-${c.bootcampId}`}>{c.title}</h2>
                    </div>
                    {c.startDate && <MiniCountdown date={c.startDate} />}
                  </div>
                  <div className="vx-enrolled-body">
                    <div style={{ display: "grid", gap: 14 }}>
                      {c.summary && <p className="vx-muted">{c.summary}</p>}
                      <dl className="vx-facts">
                        {c.startDate && <div><dt>Starts</dt><dd>{formatStartDate(c.startDate)}</dd></div>}
                        {c.duration && <div><dt>Duration</dt><dd>{c.duration}</dd></div>}
                        {c.schedule && <div><dt>Classes</dt><dd>{c.schedule}</dd></div>}
                        {c.format && <div><dt>Where</dt><dd>{c.format}</dd></div>}
                        <div><dt>Paid</dt><dd>{formatPrice(c.amountNGN)}</dd></div>
                        <div><dt>Reference</dt><dd style={{ wordBreak: "break-all", fontSize: 12 }}>{c.reference}</dd></div>
                      </dl>
                    </div>
                    <WaitingRoom c={c} />
                  </div>
                </motion.article>
              );
            })
          )}

          {orders.length > 0 && (
            <section aria-labelledby="purchases-title" style={{ display: "grid", gap: 14, marginTop: 16 }}>
              <h2 id="purchases-title" className="vx-h2" style={{ fontSize: "clamp(28px, 1rem + 2vw, 44px)" }}>My purchases</h2>
              <div className="vx-orders">
                {orders.map((o) => <OrderCard key={o.reference} o={o} />)}
              </div>
            </section>
          )}
        </div>
      </div>
    </Shell>
  );
}
