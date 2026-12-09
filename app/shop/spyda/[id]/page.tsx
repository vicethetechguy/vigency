import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SpydaCardPage } from "@/components/vx/SpydaCardPage";
import { getPublicProducts } from "@/lib/products";
import { SPYDA_KIND_LABEL } from "@/lib/product-types";

export const revalidate = 60;

type Props = { params: Promise<{ id: string }> };

async function load(id: string) {
  const products = await getPublicProducts().catch(() => []);
  return products.find((p) => p.id === id && p.category === "spyda") ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const card = await load((await params).id);
  if (!card) return { title: "Spyda Card | Vigency" };
  return {
    title: `${card.title} — ${SPYDA_KIND_LABEL[card.creditKind ?? "ai"]} | Vigency Shop`,
    description: card.summary || `${(card.creditAmount ?? 0).toLocaleString()} Spyda credits.`,
  };
}

export default async function Page({ params }: Props) {
  const card = await load((await params).id);
  if (!card) notFound();
  return <SpydaCardPage card={card} />;
}
