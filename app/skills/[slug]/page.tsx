import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SkillPage } from "@/components/SkillPage";
import { getSkill, SKILL_SLUGS } from "@/lib/skills";
import { getPublishedWorks } from "@/lib/works";

// Refreshed on every admin change (revalidatePath), and at least once a minute.
export const revalidate = 60;
export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return SKILL_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const skill = getSkill((await params).slug);
  if (!skill) return {};
  return {
    title: `${skill.title} — Work made with AI | Vigency`,
    description: skill.intro,
  };
}

export default async function Page({ params }: Props) {
  const skill = getSkill((await params).slug);
  if (!skill) notFound();
  const works = await getPublishedWorks(skill.slug).catch(() => []);
  return <SkillPage slug={skill.slug} works={works} />;
}
