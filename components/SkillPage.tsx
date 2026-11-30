"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Link2, Play, X } from "lucide-react";
import { SiteFooter, SiteHeader, Spark } from "./SiteChrome";
import { StripeLink } from "./StripeTransition";
import { SKILL_ICONS } from "./skillIcons";
import { getSkill, SKILLS, type SkillSlug } from "@/lib/skills";
import type { Work } from "@/lib/works";
import { KIND_LABEL, linkLabel, toEmbed, workImageUrl } from "@/lib/work-media";

const EASE = [0.22, 1, 0.36, 1] as const;

/* ---------------------------------------------------------------- thumbnails */

function KindBadge({ work }: { work: Work }) {
  const Icon = work.kind === "video" ? Play : work.kind === "ebook" ? BookOpen : work.kind === "link" ? Link2 : null;
  if (!Icon) return null;
  return (
    <span className="kind-badge" aria-hidden="true">
      <Icon size={14} fill={work.kind === "video" ? "currentColor" : "none"} />
    </span>
  );
}

function Thumb({ work }: { work: Work }) {
  const skill = getSkill(work.skill)!;
  if (!work.hasImage) {
    const Icon = SKILL_ICONS[work.skill];
    return (
      <div className={`thumb-empty tile-${skill.tone}`}>
        <Icon size={28} aria-hidden="true" />
        <span>{work.title}</span>
      </div>
    );
  }
  // Stored pictures are served from our own API, so a plain <img> is simplest.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={workImageUrl(work)} alt="" loading="lazy" draggable={false} />;
}

/* ---------------------------------------------------------------- swipe rail */

function SwipeRail({ works, onOpen }: { works: Work[]; onOpen: (i: number) => void }) {
  const rail = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const [progress, setProgress] = useState(0);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const update = useCallback(() => {
    const el = rail.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setProgress(max > 0 ? el.scrollLeft / max : 1);
    setAtStart(el.scrollLeft < 8);
    setAtEnd(el.scrollLeft > max - 8);
  }, []);

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update]);

  const step = (dir: 1 | -1) => {
    const el = rail.current;
    const card = el?.querySelector<HTMLElement>(".rail-card");
    if (!el || !card) return;
    el.scrollBy({ left: dir * (card.offsetWidth + 14), behavior: "smooth" });
  };

  // Mouse users can grab and swipe the rail like a phone; touch uses native scrolling.
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !rail.current) return;
    drag.current = { x: e.clientX, left: rail.current.scrollLeft, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = rail.current;
    if (!d || !el) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      el.classList.add("is-dragging");
      el.setPointerCapture(e.pointerId);
    }
    if (d.moved) el.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    const el = rail.current;
    const moved = drag.current?.moved;
    el?.classList.remove("is-dragging");
    // Settle on the nearest card, like a native swipe.
    if (el && moved) {
      const card = el.querySelector<HTMLElement>(".rail-card");
      if (card) {
        const w = card.offsetWidth + 14;
        el.scrollTo({ left: Math.round(el.scrollLeft / w) * w, behavior: "smooth" });
      }
    }
    setTimeout(() => (drag.current = null), 0);
  };

  return (
    <div className="rail-wrap">
      <div
        ref={rail}
        className="rail"
        onScroll={update}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        role="group"
        aria-label="Featured work. Swipe or use the arrows to see more."
      >
        {works.map((w, i) => (
          <motion.button
            key={w.id}
            type="button"
            className="rail-card"
            onClick={() => !drag.current?.moved && onOpen(i)}
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "0px -5% 0px 0px" }}
            transition={{ duration: 0.6, ease: EASE, delay: Math.min(i, 5) * 0.07 }}
            aria-label={`Open ${w.title}`}
          >
            <div className="rail-media">
              <Thumb work={w} />
              <KindBadge work={w} />
            </div>
            <div className="rail-meta">
              <span className="eyebrow">{w.category}</span>
              <strong>{w.title}</strong>
            </div>
          </motion.button>
        ))}
      </div>

      <div className="rail-controls">
        <span className="swipe-hint" aria-hidden="true">
          Swipe <ArrowRight size={14} />
        </span>
        <div className="rail-progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${Math.max(0.08, progress)})` }} />
        </div>
        <div className="rail-arrows">
          <button type="button" className="round-btn" onClick={() => step(-1)} disabled={atStart} aria-label="Previous">
            <ArrowLeft size={18} />
          </button>
          <button type="button" className="round-btn is-pink" onClick={() => step(1)} disabled={atEnd} aria-label="Next">
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- viewer */

function Media({ work }: { work: Work }) {
  if (work.kind === "video" && work.mediaUrl) {
    const embed = toEmbed(work.mediaUrl);
    if (embed.type === "iframe") {
      return (
        <div className="viewer-video">
          <iframe
            src={embed.src}
            title={work.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
      );
    }
    if (embed.type === "video") {
      return (
        <div className="viewer-video">
          <video src={embed.src} controls playsInline poster={work.hasImage ? workImageUrl(work) : undefined} />
        </div>
      );
    }
  }
  if (work.hasImage) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="viewer-img" src={workImageUrl(work)} alt={work.title} draggable={false} />;
  }
  return (
    <div className="viewer-img viewer-blank">
      <Thumb work={work} />
    </div>
  );
}

function WorkViewer({ works, index, onClose, onIndex }: { works: Work[]; index: number; onClose: () => void; onIndex: (i: number) => void }) {
  const [dir, setDir] = useState(1);
  const reduce = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const work = works[index];
  const canSwipeMedia = work.kind !== "video";

  const go = useCallback(
    (d: 1 | -1) => {
      const next = index + d;
      if (next < 0 || next >= works.length) return;
      setDir(d);
      onIndex(next);
    },
    [index, works.length, onIndex]
  );

  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      prevFocus?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  const skill = getSkill(work.skill)!;

  return (
    <motion.div
      className="viewer"
      role="dialog"
      aria-modal="true"
      aria-label={work.title}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div className="viewer-top">
        <span className="eyebrow">
          {skill.title} &middot; {String(index + 1).padStart(2, "0")} / {String(works.length).padStart(2, "0")}
        </span>
        <button ref={closeRef} type="button" className="round-btn is-light" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
      </div>

      <div className="viewer-body">
        <div className="viewer-stage">
          <AnimatePresence initial={false} custom={dir} mode="popLayout">
            <motion.div
              key={work.id}
              className="viewer-slide"
              custom={dir}
              variants={{
                enter: (d: number) => ({ x: reduce ? 0 : d > 0 ? "45%" : "-45%", opacity: 0 }),
                center: { x: 0, opacity: 1 },
                exit: (d: number) => ({ x: reduce ? 0 : d > 0 ? "-45%" : "45%", opacity: 0 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.45, ease: EASE }}
              drag={canSwipeMedia && works.length > 1 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.5}
              onDragEnd={(_, { offset, velocity }) => {
                if (offset.x < -80 || velocity.x < -500) go(1);
                else if (offset.x > 80 || velocity.x > 500) go(-1);
              }}
            >
              <Media work={work} />
            </motion.div>
          </AnimatePresence>

          {works.length > 1 && (
            <>
              <button type="button" className="round-btn is-light viewer-prev" onClick={() => go(-1)} disabled={index === 0} aria-label="Previous work">
                <ArrowLeft size={18} />
              </button>
              <button type="button" className="round-btn is-pink viewer-next" onClick={() => go(1)} disabled={index === works.length - 1} aria-label="Next work">
                <ArrowRight size={18} />
              </button>
            </>
          )}
        </div>

        <aside className="viewer-info">
          <span className="tag tag-dark">{work.category}</span>
          <h2>{work.title}</h2>
          {work.credit && <p className="viewer-credit">By {work.credit}</p>}
          {work.description && <p className="viewer-desc">{work.description}</p>}
          <div className="viewer-actions">
            {work.mediaUrl && (work.kind !== "video" || toEmbed(work.mediaUrl).type === "link") && (
              <a href={work.mediaUrl} target="_blank" rel="noopener noreferrer" className="btn btn-pink">
                {linkLabel(work)} <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            )}
            <span className="viewer-kind">{KIND_LABEL[work.kind]}</span>
          </div>
          {works.length > 1 && <p className="viewer-tip">Swipe, or use the arrow keys, to see the next one.</p>}
        </aside>
      </div>
    </motion.div>
  );
}

/* ---------------------------------------------------------------- page */

export function SkillPage({ slug, works }: { slug: SkillSlug; works: Work[] }) {
  const skill = getSkill(slug)!;
  const Icon = SKILL_ICONS[slug];
  const [category, setCategory] = useState<string>("All");
  const [viewer, setViewer] = useState<{ list: Work[]; index: number } | null>(null);

  const featured = useMemo(() => {
    const f = works.filter((w) => w.featured);
    return (f.length >= 3 ? f : works).slice(0, 10);
  }, [works]);

  const filtered = useMemo(() => (category === "All" ? works : works.filter((w) => w.category === category)), [works, category]);
  const usedCategories = useMemo(() => skill.items.filter((c) => works.some((w) => w.category === c)), [skill.items, works]);
  const others = SKILLS.filter((s) => s.slug !== slug);

  return (
    <main className="site" id="top">
      <SiteHeader />

      {/* ---------- Hero ---------- */}
      <section className="wrap skill-hero" aria-labelledby="skill-title">
        <motion.div
          className="card-ink skill-hero-main"
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          <div className="skill-hero-top">
            <StripeLink href="/#skills" className="tag tag-dark tag-link">
              <ArrowLeft size={12} aria-hidden="true" /> All skills
            </StripeLink>
            <span className="skill-hero-icon" aria-hidden="true"><Icon size={22} /></span>
          </div>
          <span className="eyebrow eyebrow-pink">Skill {skill.n}</span>
          <h1 id="skill-title">{skill.title}</h1>
          <p className="hero-lead">{skill.intro}</p>
          <ul className="chips chips-dark" aria-label={`${skill.title} skills`}>
            {skill.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <span className="notch">
            <a href="#work" className="notch-btn" aria-label="Scroll to the work">
              <ArrowDown size={20} aria-hidden="true" />
            </a>
          </span>
        </motion.div>

        <motion.div
          className="skill-hero-side"
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: EASE, delay: 0.08 }}
        >
          <div className={`tile tile-${skill.tone === "pink" ? "plum" : "pink"} skill-count`}>
            <strong>{String(works.length).padStart(2, "0")}</strong>
            <span>{works.length === 1 ? "work" : "works"} made with AI</span>
          </div>
          <div className="tile tile-gray skill-time">
            <strong>&lt;2 days</strong>
            <span>to learn the workflow behind them</span>
          </div>
          <nav className="other-skills" aria-label="Other skills">
            <span className="eyebrow">Other skills</span>
            <ul>
              {others.map((s) => {
                const OIcon = SKILL_ICONS[s.slug];
                return (
                  <li key={s.slug}>
                    <StripeLink href={`/skills/${s.slug}`}>
                      <span className="other-n">{s.n}</span>
                      <OIcon size={16} aria-hidden="true" />
                      <span className="other-title">{s.title}</span>
                      <ArrowRight size={16} aria-hidden="true" className="other-arrow" />
                    </StripeLink>
                  </li>
                );
              })}
            </ul>
          </nav>
        </motion.div>
      </section>

      {works.length === 0 ? (
        <section className="section wrap" id="work">
          <div className="empty-work">
            <Spark />
            <h2>Work from this track is on its way</h2>
            <p>We&rsquo;re adding projects from recent Vigency bootcamps. In the meantime, join a bootcamp and make the first one.</p>
            <StripeLink href="/#bootcamps" className="btn btn-ink">
              See upcoming bootcamps <ArrowRight size={16} aria-hidden="true" />
            </StripeLink>
          </div>
        </section>
      ) : (
        <>
          {/* ---------- Featured swipe rail ---------- */}
          <section className="section wrap featured" id="work" aria-labelledby="featured-title">
            <div className="split-head split-head-top">
              <h2 id="featured-title">Featured work</h2>
              <p>Swipe through what Vigency learners made with AI. Tap any piece to open it full size.</p>
            </div>
            <SwipeRail works={featured} onOpen={(index) => setViewer({ list: featured, index })} />
          </section>

          {/* ---------- All work ---------- */}
          <section className="section wrap all-work" aria-labelledby="all-title">
            <div className="all-head">
              <h2 id="all-title">All {skill.title.toLowerCase()} work</h2>
              {usedCategories.length > 1 && (
                <div className="filter" role="group" aria-label="Filter by category">
                  {["All", ...usedCategories].map((c) => (
                    <button key={c} type="button" className={category === c ? "is-active" : undefined} aria-pressed={category === c} onClick={() => setCategory(c)}>
                      {category === c && <motion.span layoutId="filter-pill" className="filter-pill" transition={{ duration: 0.35, ease: EASE }} />}
                      <span>{c}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <motion.ul className="work-grid" layout>
              <AnimatePresence mode="popLayout">
                {filtered.map((w, i) => (
                  <motion.li
                    key={w.id}
                    layout
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.45, ease: EASE, delay: Math.min(i, 8) * 0.04 }}
                  >
                    <button type="button" className="work-card" onClick={() => setViewer({ list: filtered, index: i })} aria-label={`Open ${w.title}`}>
                      <div className="work-media">
                        <Thumb work={w} />
                        <KindBadge work={w} />
                      </div>
                      <div className="work-meta">
                        <span className="eyebrow">{w.category}</span>
                        <strong>{w.title}</strong>
                        {w.credit && <span className="work-credit">{w.credit}</span>}
                      </div>
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          </section>
        </>
      )}

      {/* ---------- CTA ---------- */}
      <section className="section wrap skill-cta-band" aria-labelledby="cta-title">
        <div className={`tile tile-${skill.tone === "pink" ? "plum" : "pink"} cta-tile`}>
          <div>
            <span className="skill-n">Your turn</span>
            <h2 id="cta-title">Make work like this in under two days</h2>
          </div>
          <StripeLink href="/#bootcamps" className="btn btn-ink">
            Find a {skill.title.toLowerCase()} bootcamp <ArrowRight size={16} aria-hidden="true" />
          </StripeLink>
        </div>
      </section>

      <SiteFooter />

      <AnimatePresence>
        {viewer && (
          <WorkViewer
            key="viewer"
            works={viewer.list}
            index={viewer.index}
            onIndex={(index) => setViewer((v) => (v ? { ...v, index } : v))}
            onClose={() => setViewer(null)}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
