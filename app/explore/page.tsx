import type { Metadata } from "next";
import { Explore } from "@/components/vx/Explore";
import { publishedWorks } from "@/lib/public-data";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Explore projects made with AI | Vigency",
  description: "Graphics, videos, ebooks, automations and apps made by Vigency learners with AI.",
};

export default async function Page() {
  const works = await publishedWorks();
  return <Explore works={works} />;
}
