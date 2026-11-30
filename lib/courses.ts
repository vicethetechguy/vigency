import type { Bootcamp } from './bootcamps';
import type { Work } from './works';

/**
 * A course is a bootcamp as the public sees it. The waiting room link is
 * deliberately left out: learners only get it on their dashboard after paying.
 */
export type Course = Omit<Bootcamp, 'waitingRoomUrl' | 'registerUrl'>;

export function toCourse(b: Bootcamp): Course {
  const { waitingRoomUrl: _w, registerUrl: _r, ...course } = b;
  return course;
}

/** Can people buy it right now? */
export function isBuyable(c: Pick<Course, 'status'>): boolean {
  return c.status === 'open' || c.status === 'closing';
}

/** The course a project should sell: the one the admin picked, or an open course for the same skill. */
export function courseForWork(work: Pick<Work, 'courseId' | 'skill'>, courses: Course[]): Course | null {
  const chosen = work.courseId ? courses.find((c) => c.id === work.courseId) : undefined;
  if (chosen) return chosen;
  return courses.find((c) => c.skill === work.skill && isBuyable(c)) ?? courses.find((c) => c.skill === work.skill) ?? null;
}
