"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Search } from "lucide-react";
import { StripeLink } from "@/components/StripeTransition";
import { getSkill, SKILLS, type SkillSlug } from "@/lib/skills";
import type { Work } from "@/lib/works";
import { Shell } from "./Chrome";
import { ProjectCard } from "./ProjectCard";

const EASE = [0.22, 1, 0.36, 1] as const;

function Results({ works, skill }: { works: Work[]; skill?: SkillSlug }) {
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [category, setCategory] = useState("All");
  const info = skill ? getSkill(skill) : undefined;

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return works.filter((w) => {
      if (category !== "All" && w.category !== category) return false;
      if (!needle) return true;
      return [w.title, w.description, w.category, w.credit, w.tools, getSkill(w.skill)?.title]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(needle));
    });
  }, [works, q, category]);

  const categories = info ? info.items.filter((c) => works.some((w) => w.category === c)) : [];

  return (
    <>
      <div className="vx-search-row">
        <form className="vx-search" role="search" onSubmit={(e) => e.preventDefault()}>
          <Search size={18} aria-hidden="true" />
          <label htmlFor="explore-q" className="vx-sr">Search projects</label>
          <input id="explore-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={info ? `Search ${info.title.toLowerCase()} projects` : "Search by project, skill or creator"} />
        </form>
      </div>

      {categories.length > 1 && (
        <div className="vx-tabs" role="group" aria-label="Filter by category" style={{ marginTop: 12 }}>
          {["All", ...categories].map((c) => (
            <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}>
              <span>{c}</span>
            </button>
          ))}
        </div>
      )}

      {shown.length === 0 ? (
        <div className="vx-empty">
          <h2>{works.length ? "Nothing matches that search" : "Projects are on their way"}</h2>
          <p>
            {works.length
              ? "Try another word, or clear the search to see everything."
              : `We’re adding work from recent Vigency courses${info ? ` in ${info.title.toLowerCase()}` : ""}. Get a course and make the first one.`}
          </p>
          <StripeLink href="/courses" className="vx-btn vx-btn-yellow">See courses <ArrowRight size={16} /></StripeLink>
        </div>
      ) : (
        <motion.ul className="vx-project-grid" layout>
          <AnimatePresence mode="popLayout">
            {shown.map((w, i) => (
              <motion.li
                key={w.id}
                layout
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.5, ease: EASE, delay: Math.min(i, 8) * 0.05 }}
              >
                <ProjectCard work={w} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
    </>
  );
}

/** Reference screen 3: "Explore collections" with tabs for every skill. */
export function Explore({ works, skill }: { works: Work[]; skill?: SkillSlug }) {
  const info = skill ? getSkill(skill) : undefined;
  return (
    <Shell>
      <section className="vx-wrap vx-explore-hero" aria-labelledby="explore-title">
        <motion.h1 id="explore-title" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
          {info ? `Explore ${info.title.toLowerCase()}` : "Explore projects"}
        </motion.h1>
        <p className="vx-muted" style={{ marginTop: 12, maxWidth: "56ch" }}>
          {info ? info.intro : "Everything Vigency learners have made with AI. Tap a project to see how it was done and get the course behind it."}
        </p>

        <nav className="vx-tabs" aria-label="Skills">
          <StripeLink href="/explore" aria-current={!skill ? "page" : undefined}><span>Trending</span></StripeLink>
          {SKILLS.map((s) => (
            <StripeLink key={s.slug} href={`/explore/${s.slug}`} aria-current={skill === s.slug ? "page" : undefined}>
              <span>{s.title}</span>
            </StripeLink>
          ))}
        </nav>

        <Suspense fallback={null}>
          <Results works={works} skill={skill} />
        </Suspense>
      </section>
    </Shell>
  );
}
