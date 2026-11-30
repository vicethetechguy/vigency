"use client";

import { BookOpen, LayoutGrid, Link2, Play } from "lucide-react";
import { StripeLink } from "@/components/StripeTransition";
import { SKILL_ICONS } from "@/components/skillIcons";
import { getSkill } from "@/lib/skills";
import type { Work } from "@/lib/works";
import { workImageUrl } from "@/lib/work-media";
import { Avatar } from "./Chrome";

export function KindIcon({ kind, size = 16 }: { kind: Work["kind"]; size?: number }) {
  if (kind === "video") return <Play size={size} fill="currentColor" aria-hidden="true" />;
  if (kind === "ebook") return <BookOpen size={size} aria-hidden="true" />;
  if (kind === "link") return <Link2 size={size} aria-hidden="true" />;
  return <LayoutGrid size={size} aria-hidden="true" />;
}

/** Card from the reference "Explore collections" screen: big image, creator pill, corner button. */
export function ProjectCard({ work }: { work: Work }) {
  const skill = getSkill(work.skill)!;
  const Icon = SKILL_ICONS[work.skill];
  const by = work.credit || "Vigency learner";
  return (
    <StripeLink href={`/project/${work.id}`} className="vx-project-card" aria-label={`${work.title}, ${skill.title}. By ${by}.`}>
      {work.hasImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={workImageUrl(work)} alt="" loading="lazy" />
      ) : (
        <span className="vx-project-blank" style={{ background: "var(--panel-2)" }}>
          <Icon size={30} aria-hidden="true" />
          <strong>{work.title}</strong>
        </span>
      )}
      {work.kind !== "image" && (
        <span className="vx-kind"><KindIcon kind={work.kind} /></span>
      )}
      <span className="vx-made-by">
        <Avatar seed={by} />
        <span>{work.hasImage ? work.title : by}</span>
      </span>
      <span className="vx-corner" aria-hidden="true">
        <span><LayoutGrid size={18} /></span>
      </span>
    </StripeLink>
  );
}
