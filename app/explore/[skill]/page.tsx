import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Explore } from "@/components/vx/Explore";
import { getSkill, SKILL_SLUGS } from "@/lib/skills";
import { publishedWorks } from "@/lib/public-data";

export const revalidate = 60;
export const dynamicParams = false;

type Props = { params: Promise<{ skill: string }> };

export function generateStaticParams() {
  return SKILL_SLUGS.map((skill) => ({ skill }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const skill = getSkill((await params).skill);
  return skill ? { title: `Explore ${skill.title} | Vigency`, description: skill.intro } : {};
}

export default async function Page({ params }: Props) {
  const skill = getSkill((await params).skill);
  if (!skill) notFound();
  const works = (await publishedWorks()).filter((w) => w.skill === skill.slug);
  return <Explore works={works} skill={skill.slug} />;
}
