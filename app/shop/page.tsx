import type { Metadata } from "next";
import { Shop } from "@/components/vx/Shop";
import { getPublicProducts } from "@/lib/products";
import { publicCourses } from "@/lib/public-data";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Shop — Spyda codes, prompt systems, AI skills and tools | Vigency",
  description: "Spyda credit codes, prompt systems, AI skill courses and digital tools from Vigency.",
};

export default async function Page() {
  const [products, courses] = await Promise.all([getPublicProducts().catch(() => []), publicCourses()]);
  return <Shop products={products} courses={courses.filter((c) => c.status !== "draft")} />;
}
