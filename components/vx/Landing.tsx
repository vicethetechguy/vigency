"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, LayoutGrid, Plus } from "lucide-react";
import { StripeLink } from "@/components/StripeTransition";
import { SKILL_ICONS } from "@/components/skillIcons";
import { ZeroClubSection } from "@/components/ZeroClubSection";
import { SKILLS, type SkillSlug } from "@/lib/skills";
import type { Course } from "@/lib/courses";
import type { Review } from "@/lib/engagement";
import { formatPrice } from "@/lib/bootcamp-format";
import { Avatar, Marquee, Shell, Stars } from "./Chrome";
import { CountdownPill } from "./Countdown";
import { GetCourseButton } from "./GetCourse";
import { CourseCard } from "./CourseCard";

const EASE = [0.22, 1, 0.36, 1] as const;

export type Slide = {
  id: string;
  href: string;
  image: string;
  title: string;
  by: string;
  skill: SkillSlug;
  course: Course | null;
};

export type PublicReview = Omit<Review, "userId"> & { workTitle?: string };

const FAQ = [
  ["Do I need any experience?", "No. Every course starts from zero and shows you the AI workflow step by step, so you can follow along even if you’ve never designed, edited or coded before."],
  ["Will I really be able to do these tasks in under two days?", "Yes, that’s the point. Each course teaches you the AI workflow professionals use. Once you have it, work like a brand kit, an edited video ad, an ebook or a working web app takes you less than two days instead of one to three months."],
  ["How do I pay and join?", "Tap Get course, sign in, and pay securely with Paystack. Your dashboard then shows the course and the waiting room link to join before classes start."],
  ["Where do classes happen?", "Live on Zero Club. Your dashboard explains how to join and what to prepare."],
];

/** The hero's changing word: Learn → Create → Earn, sliding up in turn. "with AI" stays put. */
function RotatingWord({ words }: { words: string[] }) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % words.length), 2400);
    return () => clearInterval(t);
  }, [words.length]);
  return (
    <motion.span className="vx-rotator" layout transition={{ duration: 0.5, ease: EASE }} aria-hidden="true">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={words[i]}
          className="vx-rotator-word"
          initial={reduce ? { opacity: 0 } : { y: "70%", opacity: 0, filter: "blur(8px)" }}
          animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
          exit={reduce ? { opacity: 0 } : { y: "-70%", opacity: 0, filter: "blur(8px)" }}
          transition={{ duration: reduce ? 0.2 : 0.55, ease: EASE }}
        >
          {words[i]}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}

function FeatureCarousel({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const reduce = useReducedMotion();
  const slide = slides[index];

  useEffect(() => {
    if (reduce || slides.length < 2) return;
    const t = setTimeout(() => {
      setDir(1);
      setIndex((i) => (i + 1) % slides.length);
    }, 6500);
    return () => clearTimeout(t);
  }, [index, slides.length, reduce]);

  const go = (d: 1 | -1) => {
    setDir(d);
    setIndex((i) => (i + d + slides.length) % slides.length);
  };

  return (
    <div className="vx-feature">
      <motion.div
        className="vx-feature-stage"
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, ease: EASE, delay: 0.1 }}
      >
        <AnimatePresence initial={false} custom={dir}>
          <motion.div
            key={slide.id}
            className="vx-feature-card"
            custom={dir}
            initial={{ x: reduce ? 0 : dir > 0 ? "100%" : "-100%", opacity: reduce ? 0 : 1 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: reduce ? 0 : dir > 0 ? "-35%" : "35%", opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.7, ease: EASE }}
            drag={slides.length > 1 ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.4}
            onDragEnd={(_, { offset, velocity }) => {
              if (offset.x < -70 || velocity.x < -500) go(1);
              else if (offset.x > 70 || velocity.x > 500) go(-1);
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={slide.image} alt={slide.title} draggable={false} />
            <CountdownPill date={slide.course?.startDate} label="Course in" />
            <div className="vx-feature-info">
              <StripeLink href={slide.href} className="vx-made-by">
                <Avatar seed={slide.by} />
                <span>{slide.by}</span>
              </StripeLink>
              <h3>{slide.title}</h3>
              <div className="vx-price-row">
                {slide.course ? (
                  <>
                    <div className="vx-price">
                      <strong>{formatPrice(slide.course.price)}</strong>
                      {slide.course.originalPrice ? <s>{formatPrice(slide.course.originalPrice)}</s> : null}
                    </div>
                    <GetCourseButton course={slide.course} className="vx-btn vx-btn-yellow vx-btn-sm" />
                  </>
                ) : (
                  <StripeLink href={slide.href} className="vx-btn vx-btn-yellow vx-btn-sm">
                    See the project <ArrowRight size={16} />
                  </StripeLink>
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
        <StripeLink href={slide.href} className="vx-corner" aria-label={`Open ${slide.title}`}>
          <span><LayoutGrid size={18} /></span>
        </StripeLink>
      </motion.div>
      {slides.length > 1 && (
        <div className="vx-dots" role="group" aria-label="Choose a featured project">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Show ${s.title}`}
              aria-current={i === index ? "true" : undefined}
              onClick={() => {
                setDir(i > index ? 1 : -1);
                setIndex(i);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function Landing({
  slides,
  counts,
  courses,
  reviews,
}: {
  slides: Slide[];
  counts: Partial<Record<SkillSlug, number>>;
  courses: Course[];
  reviews: PublicReview[];
}) {
  const people = reviews.length
    ? reviews.slice(0, 8).map((r) => ({ key: r.id, name: r.name, sub: `★ ${r.rating}.0 · ${r.workTitle ?? "Review"}` }))
    : SKILLS.map((s) => ({ key: s.slug, name: s.title, sub: `${counts[s.slug] ?? 0} projects` }));

  return (
    <Shell>
      <Marquee
        items={[
          { text: "Pro work in under 2 days" },
          ...SKILLS.map((s) => ({ text: s.title, seed: s.slug })),
          { text: "Months of work, done in days" },
        ]}
      />

      {/* ---------- Hero (reference screen 1) ---------- */}
      <section className="vx-wrap vx-hero" aria-labelledby="hero-title">
        <motion.div className="vx-hero-copy" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
          <h1 id="hero-title" aria-label="Learn, create and earn with AI">
            <RotatingWord words={["Learn", "Create", "Earn"]} />
            <br />
            <span aria-hidden="true">with AI</span>
          </h1>
          <p className="vx-hero-lead" style={{ marginTop: 18 }}>
            Do in under two days what top professionals take one to three months to do. Explore real projects made with AI, then get the course that teaches them.
          </p>
          <div className="vx-hero-actions" style={{ marginTop: 22 }}>
            <StripeLink href="/explore" className="vx-btn vx-btn-yellow">Explore projects <ArrowRight size={18} /></StripeLink>
            <StripeLink href="/courses" className="vx-btn vx-btn-line">See courses</StripeLink>
          </div>
        </motion.div>
        <FeatureCarousel slides={slides} />
        <motion.ul className="vx-people" aria-label={reviews.length ? "Recent reviews" : "Skills"} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE, delay: 0.15 }}>
          {people.map((p) => (
            <li key={p.key} className="vx-person">
              <Avatar seed={p.name} />
              <span>
                <strong>{p.name}</strong>
                <span>{p.sub}</span>
              </span>
            </li>
          ))}
        </motion.ul>
      </section>

      {/* ---------- Explore by skill ---------- */}
      <section className="vx-wrap vx-section" aria-labelledby="skills-title">
        <div className="vx-head">
          <div>
            <span className="vx-eyebrow is-yellow">Explore</span>
            <h2 id="skills-title" className="vx-h2" style={{ marginTop: 10 }}>Five AI skills</h2>
          </div>
          <p>Tap any skill card to open its page and see everything Vigency learners have made with it.</p>
        </div>
        <ul className="vx-skill-grid">
          {SKILLS.map((s) => {
            const Icon = SKILL_ICONS[s.slug];
            const count = counts[s.slug] ?? 0;
            return (
              <li key={s.slug} className={`vx-skill-cell is-${s.slug}`}>
                <StripeLink href={`/explore/${s.slug}`} className="vx-skill-tile" aria-label={`Explore ${s.title}: ${count} projects`}>
                  <div className="vx-skill-top">
                    <span className="vx-skill-icon"><Icon size={20} aria-hidden="true" /></span>
                    <span className="vx-skill-count">{count} {count === 1 ? "project" : "projects"}</span>
                  </div>
                  <div>
                    <h3>{s.title}</h3>
                    <p style={{ marginTop: 8 }}>{s.items.join(" · ")}</p>
                  </div>
                  <span className="vx-skill-cta" aria-hidden="true">
                    Tap to explore
                    <span className="vx-skill-arrow"><ArrowUpRight size={18} /></span>
                  </span>
                </StripeLink>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---------- Courses ---------- */}
      <section className="vx-wrap vx-section" id="courses" aria-labelledby="courses-title">
        <div className="vx-head">
          <div>
            <span className="vx-eyebrow is-yellow">Courses</span>
            <h2 id="courses-title" className="vx-h2" style={{ marginTop: 10 }}>Get a course</h2>
          </div>
          <StripeLink href="/courses" className="vx-btn vx-btn-line vx-btn-sm">All courses <ArrowUpRight size={16} /></StripeLink>
        </div>
        {courses.length ? (
          <ul className="vx-course-grid">
            {courses.slice(0, 3).map((c) => (
              <li key={c.id}><CourseCard course={c} /></li>
            ))}
          </ul>
        ) : (
          <div className="vx-empty" style={{ marginTop: 0 }}>
            <h2>New courses are on the way</h2>
            <p>Courses are announced in the Vigency community first.</p>
          </div>
        )}
      </section>

      {/* ---------- How it works ---------- */}
      <section className="vx-wrap vx-section" aria-labelledby="how-title">
        <div className="vx-head">
          <div>
            <span className="vx-eyebrow is-yellow">How it works</span>
            <h2 id="how-title" className="vx-h2" style={{ marginTop: 10 }}>From zero to shipped</h2>
          </div>
        </div>
        <ol className="vx-how">
          {[
            ["01", "Explore the work", "Browse projects learners made with AI and pick the one you want to be able to make."],
            ["02", "Get the course", "Pay securely with Paystack. Your dashboard opens with the course and its waiting room."],
            ["03", "Do it in under 2 days", "With the workflow in hand, finish tasks that take professionals months in less than two days: work you can post, sell or hand to a client."],
          ].map(([n, title, text]) => (
            <li key={n}>
              <b>{n}</b>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Testimonials preview ---------- */}
      {reviews.length > 0 && (
        <section className="vx-wrap vx-section" aria-labelledby="quotes-title">
          <div className="vx-head">
            <div>
              <span className="vx-eyebrow is-yellow">Testimonials</span>
              <h2 id="quotes-title" className="vx-h2" style={{ marginTop: 10 }}>What people say</h2>
            </div>
            <StripeLink href="/testimonials" className="vx-btn vx-btn-line vx-btn-sm">All testimonials <ArrowUpRight size={16} /></StripeLink>
          </div>
          <ul className="vx-quote-grid">
            {reviews.slice(0, 3).map((r) => (
              <li key={r.id} className="vx-quote">
                <Stars value={r.rating} />
                <blockquote>&ldquo;{r.text}&rdquo;</blockquote>
                <footer>
                  <Avatar seed={r.name} size="lg" />
                  <span>
                    <strong>{r.name}</strong>
                    <StripeLink href={`/project/${r.workId}`}>{r.workTitle ?? "See the project"}</StripeLink>
                  </span>
                </footer>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ZeroClubSection />

      {/* ---------- FAQ ---------- */}
      <section className="vx-wrap vx-section" aria-labelledby="faq-title">
        <div className="vx-faq-wrap">
          <div>
            <span className="vx-eyebrow is-yellow">FAQs</span>
            <h2 id="faq-title" className="vx-h2" style={{ marginTop: 10 }}>Questions people ask</h2>
          </div>
          <div className="vx-faq" style={{ marginTop: 20 }}>
            {FAQ.map(([q, a]) => (
              <details key={q} name="vx-faq">
                <summary>{q}<i aria-hidden="true"><Plus size={16} /></i></summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </Shell>
  );
}
