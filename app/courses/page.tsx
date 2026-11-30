import type { Metadata } from "next";
import { Shell } from "@/components/vx/Chrome";
import { CourseCard } from "@/components/vx/CourseCard";
import { publicCourses } from "@/lib/public-data";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Courses — AI skills that get pro work done in under 2 days | Vigency",
  description: "Graphics, video, ebooks, automation and development courses. Pay securely with Paystack and join the waiting room from your dashboard.",
};

export default async function Page() {
  const courses = await publicCourses();
  const sorted = [...courses.filter((c) => c.status !== "full"), ...courses.filter((c) => c.status === "full")];
  return (
    <Shell>
      <section className="vx-wrap vx-explore-hero" aria-labelledby="courses-title">
        <h1 id="courses-title">Courses</h1>
        <p className="vx-muted" style={{ marginTop: 12, maxWidth: "56ch" }}>
          Each course teaches one AI workflow, live, and ends with a real project. Pay once with Paystack, then join the waiting room from your dashboard.
        </p>
        {sorted.length ? (
          <ul className="vx-course-grid" style={{ marginTop: 28 }}>
            {sorted.map((c) => (
              <li key={c.id}><CourseCard course={c} /></li>
            ))}
          </ul>
        ) : (
          <div className="vx-empty">
            <h2>New courses are on the way</h2>
            <p>Courses are announced in the Vigency community first.</p>
          </div>
        )}
      </section>
    </Shell>
  );
}
