import { Landing } from "@/components/vx/Landing";
import { countBySkill, landingSlides, publicCourses, publicReviews, publishedWorks } from "@/lib/public-data";

// Refreshed on every admin change (revalidatePath), and at least once a minute.
export const revalidate = 60;

export default async function Home() {
  const [works, courses] = await Promise.all([publishedWorks(), publicCourses()]);
  const reviews = await publicReviews(works, 12);
  return (
    <Landing
      slides={landingSlides(works, courses)}
      counts={countBySkill(works)}
      courses={courses.filter((c) => c.status !== "full").concat(courses.filter((c) => c.status === "full"))}
      reviews={reviews}
    />
  );
}
