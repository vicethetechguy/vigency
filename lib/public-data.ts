import { getPublicCourses } from './bootcamps';
import { courseForWork, type Course } from './courses';
import { getRecentReviews } from './engagement';
import { listWorks, type Work } from './works';
import { workImageUrl } from './work-media';
import type { SkillSlug } from './skills';

/**
 * Data the public pages share. Every loader falls back to empty values so a
 * Redis outage shows empty states instead of an error page.
 */

export async function publishedWorks(): Promise<Work[]> {
  return (await listWorks().catch(() => [] as Work[])).filter((w) => w.published);
}

export async function publicCourses(): Promise<Course[]> {
  return getPublicCourses().catch(() => [] as Course[]);
}

/** Recent reviews without private user ids, with the project title attached. */
export async function publicReviews(works: Work[], limit = 60) {
  const titles = Object.fromEntries(works.map((w) => [w.id, w.title]));
  const reviews = await getRecentReviews(limit).catch(() => []);
  return reviews
    .filter((r) => titles[r.workId])
    .map(({ userId: _u, ...r }) => ({ ...r, workTitle: titles[r.workId] as string }));
}

export function countBySkill(works: Work[]): Partial<Record<SkillSlug, number>> {
  const counts: Partial<Record<SkillSlug, number>> = {};
  for (const w of works) counts[w.skill] = (counts[w.skill] ?? 0) + 1;
  return counts;
}

const FALLBACK = [
  { image: '/assets/showcase-gexipay.png', title: 'Fintech launch flyer', skill: 'graphics' as const },
  { image: '/assets/showcase-meltverse.png', title: 'Ice cream ad', skill: 'graphics' as const },
  { image: '/assets/showcase-taste.png', title: 'Food brand promo', skill: 'graphics' as const },
];

/** Slides for the landing carousel: featured works with pictures, or sample graphics until some are uploaded. */
export function landingSlides(works: Work[], courses: Course[]) {
  const withImages = works.filter((w) => w.hasImage);
  const picked = [...withImages.filter((w) => w.featured), ...withImages.filter((w) => !w.featured)].slice(0, 6);
  if (picked.length) {
    return picked.map((w) => ({
      id: w.id,
      href: `/project/${w.id}`,
      image: workImageUrl(w),
      title: w.title,
      by: w.credit || 'Vigency learner',
      skill: w.skill,
      course: courseForWork(w, courses),
    }));
  }
  const course = courses.find((c) => c.skill === 'graphics') ?? courses[0] ?? null;
  return FALLBACK.map((f, i) => ({ id: `sample-${i}`, href: '/explore/graphics', by: 'Made with AI', course, ...f }));
}
