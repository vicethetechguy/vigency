import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Project } from "@/components/vx/Project";
import { courseForWork } from "@/lib/courses";
import { publicCourses, publishedWorks } from "@/lib/public-data";
import { getSkill } from "@/lib/skills";
import { workImageUrl } from "@/lib/work-media";

export const revalidate = 60;

type Props = { params: Promise<{ id: string }> };

async function load(id: string) {
  const works = await publishedWorks();
  const work = works.find((w) => w.id === id);
  return { works, work };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { work } = await load((await params).id);
  if (!work) return { title: "Project not found | Vigency" };
  return {
    title: `${work.title} — ${getSkill(work.skill)?.title} made with AI | Vigency`,
    description: work.description || getSkill(work.skill)?.intro,
    openGraph: work.hasImage ? { images: [workImageUrl(work)] } : undefined,
  };
}

export default async function Page({ params }: Props) {
  const { works, work } = await load((await params).id);
  if (!work) notFound();
  const courses = await publicCourses();
  const related = works.filter((w) => w.skill === work.skill && w.id !== work.id).slice(0, 6);
  return <Project work={work} course={courseForWork(work, courses)} related={related} />;
}
