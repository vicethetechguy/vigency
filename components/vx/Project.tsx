"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, Check, Eye, Heart, MessageCircle, RefreshCw, Share2, Star } from "lucide-react";
import { StripeLink, useStripeNav } from "@/components/StripeTransition";
import { SKILL_ICONS } from "@/components/skillIcons";
import { formatPrice } from "@/lib/bootcamp-format";
import type { Course } from "@/lib/courses";
import type { ReviewSummary } from "@/lib/engagement";
import { getSkill } from "@/lib/skills";
import type { Work } from "@/lib/works";
import { linkLabel, toEmbed, workImageUrl } from "@/lib/work-media";
import { Avatar, COMMUNITY_URL, external, Shell, Stars, useMe } from "./Chrome";
import { GetCourseButton } from "./GetCourse";
import { ProjectCard } from "./ProjectCard";
import type { PublicReview } from "./Landing";

const EASE = [0.22, 1, 0.36, 1] as const;
const fmt = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const when = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function Media({ work }: { work: Work }) {
  if (work.kind === "video" && work.mediaUrl) {
    const embed = toEmbed(work.mediaUrl);
    if (embed.type === "iframe")
      return (
        <div className="vx-video">
          <iframe src={embed.src} title={work.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen />
        </div>
      );
    if (embed.type === "video")
      return (
        <div className="vx-video">
          <video src={embed.src} controls playsInline poster={work.hasImage ? workImageUrl(work) : undefined} />
        </div>
      );
  }
  if (work.hasImage) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={workImageUrl(work)} alt={work.title} />;
  }
  const Icon = SKILL_ICONS[work.skill];
  return (
    <div className="vx-media-blank">
      <Icon size={48} aria-hidden="true" />
    </div>
  );
}

/* ---------------------------------------------------------------- reviews */

function Reviews({ workId, next }: { workId: string; next: string }) {
  const me = useMe();
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [summary, setSummary] = useState<ReviewSummary>({ average: 0, count: 0, breakdown: [0, 0, 0, 0, 0] });
  const [mine, setMine] = useState<PublicReview | null>(null);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [posted, setPosted] = useState(false);
  const go = useStripeNav();

  const load = useCallback(async () => {
    const res = await fetch(`/api/works/${workId}/reviews`, { cache: "no-store" });
    const data = await res.json().catch(() => null);
    if (!data) return;
    setReviews(data.reviews || []);
    setSummary(data.summary);
    setMine(data.mine);
    if (data.mine) {
      setRating(data.mine.rating);
      setText(data.mine.text);
    }
  }, [workId]);

  useEffect(() => {
    load();
  }, [load, me]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/works/${workId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not post your review.");
      setPosted(true);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not post your review.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="vx-card vx-rating" aria-labelledby="reviews-title">
      <h2 id="reviews-title" style={{ marginBottom: 0 }}>Ratings and comments</h2>

      <div className="vx-rating-top">
        <div className="vx-rating-score">
          <strong>{summary.count ? summary.average.toFixed(1) : "–"}</strong>
          <Stars value={summary.average} size={14} />
          <span style={{ display: "block", marginTop: 4 }}>{summary.count} {summary.count === 1 ? "review" : "reviews"}</span>
        </div>
        <div className="vx-bars" aria-hidden="true">
          {[5, 4, 3, 2, 1].map((n) => {
            const c = summary.breakdown[n - 1];
            return (
              <div key={n}>
                <span>{n}</span>
                <i><span style={{ width: summary.count ? `${(c / summary.count) * 100}%` : 0 }} /></i>
                <span>{c}</span>
              </div>
            );
          })}
        </div>
      </div>

      {me ? (
        <form className="vx-review-form" onSubmit={submit}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Avatar seed={me.name} />
            <strong style={{ fontSize: 14 }}>{mine ? "Update your review" : `What do you think, ${me.name.split(" ")[0]}?`}</strong>
          </div>
          <div className="vx-star-pick" role="radiogroup" aria-label="Your rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                className={n <= rating ? "is-on" : undefined}
                onClick={() => setRating(n)}
              >
                <Star size={26} fill="currentColor" aria-hidden="true" />
              </button>
            ))}
          </div>
          <label htmlFor="review-text" className="vx-sr">Your comment</label>
          <textarea id="review-text" className="vx-textarea" value={text} onChange={(e) => setText(e.target.value)} placeholder="Tell people how this project makes you feel" maxLength={800} />
          {error && <p className="vx-error" role="alert">{error}</p>}
          {posted && !error && <p className="vx-success" role="status"><Check size={14} aria-hidden="true" /> Thanks! Your review is live.</p>}
          <button type="submit" className="vx-btn vx-btn-yellow" disabled={saving || rating === 0 || text.trim().length < 3}>
            {saving ? "Posting…" : mine ? "Update review" : "Post review"}
          </button>
        </form>
      ) : me === null ? (
        <div className="vx-signin-prompt">
          <span><MessageCircle size={16} aria-hidden="true" style={{ verticalAlign: "-3px", marginRight: 8 }} />Sign in to rate this project and say what you feel.</span>
          <button type="button" className="vx-btn vx-btn-yellow vx-btn-sm" onClick={() => go(`/signin?next=${encodeURIComponent(next)}`)}>Sign in to comment</button>
        </div>
      ) : null}

      <ul className="vx-reviews">
        <AnimatePresence initial={false}>
          {reviews.map((r) => (
            <motion.li key={r.id} className="vx-review" layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
              <Avatar seed={r.name} size="lg" />
              <div>
                <div className="vx-review-head">
                  <strong>{r.name}</strong>
                  <Stars value={r.rating} size={12} />
                  <time dateTime={new Date(r.updatedAt).toISOString()}>{when(r.updatedAt)}</time>
                </div>
                <p>{r.text}</p>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
        {reviews.length === 0 && <li className="vx-muted" style={{ fontSize: 14 }}>No reviews yet. Be the first to say what you think.</li>}
      </ul>
    </section>
  );
}

/* ---------------------------------------------------------------- page */

export function Project({ work, course, related }: { work: Work; course: Course | null; related: Work[] }) {
  const skill = getSkill(work.skill)!;
  const Icon = SKILL_ICONS[work.skill];
  const pathname = usePathname();
  const go = useStripeNav();
  const me = useMe();
  const [stats, setStats] = useState({ views: 0, likes: 0, liked: false });
  const [copied, setCopied] = useState(false);
  const by = work.credit || "Vigency learner";
  const steps = (work.process || "").split("\n").map((s) => s.replace(/^\s*(\d+[.)]|[-*•])\s*/, "").trim()).filter(Boolean);
  const tools = (work.tools || "").split(",").map((t) => t.trim()).filter(Boolean);

  const loadStats = useCallback(async () => {
    const res = await fetch(`/api/works/${work.id}/stats`, { cache: "no-store" });
    if (res.ok) setStats(await res.json());
  }, [work.id]);

  useEffect(() => {
    fetch(`/api/works/${work.id}/stats`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "view" }) })
      .catch(() => null)
      .finally(loadStats);
  }, [work.id, loadStats]);

  useEffect(() => {
    if (me !== undefined) loadStats();
  }, [me, loadStats]);

  const like = async () => {
    if (!me) {
      go(`/signin?next=${encodeURIComponent(pathname)}`);
      return;
    }
    setStats((s) => ({ ...s, liked: !s.liked, likes: s.likes + (s.liked ? -1 : 1) }));
    const res = await fetch(`/api/works/${work.id}/stats`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "like" }) });
    if (res.ok) {
      const d = await res.json();
      setStats((s) => ({ ...s, liked: d.liked, likes: d.likes }));
    } else loadStats();
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: work.title, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* cancelled */
    }
  };

  const showLink = work.mediaUrl && (work.kind !== "video" || toEmbed(work.mediaUrl).type === "link");

  return (
    <Shell>
      <div className="vx-wrap" style={{ paddingTop: 10 }}>
        <StripeLink href={`/explore/${skill.slug}`} className="vx-chip"><ArrowLeft size={14} aria-hidden="true" /> {skill.title}</StripeLink>
      </div>

      <article className="vx-wrap vx-project" aria-labelledby="project-title">
        <motion.div className="vx-project-media-col" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, ease: EASE }}>
          <div className="vx-media">
            <Media work={work} />
            {work.kind !== "video" && (
              <div className="vx-badge-col" aria-hidden="true">
                <Icon size={18} style={{ margin: "0 auto" }} />
                <span><b>{skill.n}</b>{skill.title}</span>
                <span><b>&lt;2</b>days</span>
              </div>
            )}
            <button type="button" className={`vx-like${stats.liked ? " is-on" : ""}`} onClick={like} aria-pressed={stats.liked} aria-label={stats.liked ? "Remove from favourites" : "Add to favourites"}>
              <Heart size={22} fill={stats.liked ? "currentColor" : "none"} />
            </button>
          </div>
        </motion.div>

        <motion.div className="vx-project-info" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, ease: EASE, delay: 0.08 }}>
          <div className="vx-title-row">
            <h1 id="project-title">{work.title}</h1>
            <div className="vx-title-actions">
              <button type="button" className="vx-icon-btn" onClick={loadStats} aria-label="Refresh counts"><RefreshCw size={16} /></button>
              <button type="button" className="vx-icon-btn" onClick={share} aria-label={copied ? "Link copied" : "Share"}>
                {copied ? <Check size={16} /> : <Share2 size={16} />}
              </button>
            </div>
          </div>

          <div className="vx-owner">
            <Avatar seed={by} size="lg" />
            <div>
              <small>Made by</small>
              <strong>{by}</strong>
            </div>
            <span className="vx-chip" style={{ marginLeft: "auto" }}>{work.category}</span>
          </div>

          <div className="vx-meta">
            <span><Eye size={15} aria-hidden="true" /> <strong>{fmt.format(stats.views)}</strong> views</span>
            <span><Heart size={15} aria-hidden="true" /> <strong>{fmt.format(stats.likes)}</strong> favourites</span>
          </div>

          {work.description && <p className="vx-desc">{work.description}</p>}

          {/* ---------- Get course ---------- */}
          <div className="vx-buy">
            <span className="vx-eyebrow is-yellow">Love what you see?</span>
            {course ? (
              <>
                <strong style={{ fontSize: 18, fontWeight: 700 }}>{course.title}</strong>
                <div className="vx-buy-price">
                  <strong>{formatPrice(course.price)}</strong>
                  {course.originalPrice ? <s>{formatPrice(course.originalPrice)}</s> : null}
                </div>
                <div className="vx-buy-actions">
                  <GetCourseButton course={course} className="vx-btn vx-btn-yellow" />
                  <a href={COMMUNITY_URL} {...external} className="vx-btn vx-btn-line">Ask a question</a>
                </div>
                <small>Learn the exact workflow behind this project, then make work like it in under two days.</small>
              </>
            ) : (
              <>
                <strong style={{ fontSize: 18, fontWeight: 700 }}>The {skill.title.toLowerCase()} course opens soon</strong>
                <div className="vx-buy-actions">
                  <StripeLink href="/courses" className="vx-btn vx-btn-yellow">See courses</StripeLink>
                  <a href={COMMUNITY_URL} {...external} className="vx-btn vx-btn-line">Get notified</a>
                </div>
              </>
            )}
          </div>

          {/* ---------- How it was done ---------- */}
          {(steps.length > 0 || tools.length > 0 || showLink) && (
            <section className="vx-card" aria-labelledby="how-done-title">
              <h2 id="how-done-title">How it was done</h2>
              {steps.length > 0 && (
                <ol className="vx-steps">
                  {steps.map((s, i) => <li key={i}>{s}</li>)}
                </ol>
              )}
              {tools.length > 0 && (
                <div className="vx-tools" aria-label="Tools used">
                  {tools.map((t) => <span key={t} className="vx-chip is-purple">{t}</span>)}
                </div>
              )}
              {showLink && (
                <a href={work.mediaUrl} {...external} className="vx-btn vx-btn-dark vx-btn-sm" style={{ marginTop: 16 }}>
                  {linkLabel(work)} <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              )}
            </section>
          )}

          <Reviews workId={work.id} next={pathname} />
        </motion.div>
      </article>

      {related.length > 0 && (
        <section className="vx-wrap vx-section" aria-labelledby="more-title">
          <div className="vx-head">
            <h2 id="more-title" className="vx-h2">More {skill.title.toLowerCase()}</h2>
            <StripeLink href={`/explore/${skill.slug}`} className="vx-btn vx-btn-line vx-btn-sm">See all <ArrowUpRight size={16} /></StripeLink>
          </div>
          <ul className="vx-project-grid" style={{ marginTop: 0 }}>
            {related.map((w) => <li key={w.id}><ProjectCard work={w} /></li>)}
          </ul>
        </section>
      )}
    </Shell>
  );
}
