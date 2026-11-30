"use client";

import { SKILL_ICONS } from "@/components/skillIcons";
import { StripeLink } from "@/components/StripeTransition";
import { formatPrice, formatStartDate, imageUrl, STATUS_LABEL } from "@/lib/bootcamp-format";
import type { Course } from "@/lib/courses";
import { getSkill } from "@/lib/skills";
import { GetCourseButton } from "./GetCourse";

export function CourseCard({ course }: { course: Course }) {
  const skill = course.skill ? getSkill(course.skill) : undefined;
  const Icon = course.skill ? SKILL_ICONS[course.skill] : null;
  return (
    <article className="vx-course">
      {course.hasImage && (
        <div className="vx-course-img">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageUrl(course)} alt="" loading="lazy" />
        </div>
      )}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <span className={`vx-status is-${course.status}`}>{STATUS_LABEL[course.status]}</span>
        {skill && Icon && (
          <StripeLink href={`/explore/${skill.slug}`} className="vx-chip">
            <Icon size={13} aria-hidden="true" /> {skill.title}
          </StripeLink>
        )}
      </div>
      <h3>{course.title}</h3>
      {course.summary && <p>{course.summary}</p>}
      <dl className="vx-facts">
        <div><dt>Starts</dt><dd>{formatStartDate(course.startDate)}</dd></div>
        {course.duration && <div><dt>Duration</dt><dd>{course.duration}</dd></div>}
        {course.schedule && <div><dt>Classes</dt><dd>{course.schedule}</dd></div>}
        {course.format && <div><dt>Where</dt><dd>{course.format}</dd></div>}
      </dl>
      <div className="vx-course-foot">
        <div className="vx-price">
          <strong>{formatPrice(course.price)}</strong>
          {course.originalPrice ? <s>{formatPrice(course.originalPrice)}</s> : null}
        </div>
        <GetCourseButton course={course} className="vx-btn vx-btn-yellow vx-btn-sm" />
      </div>
    </article>
  );
}
