"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { GraduationCap, KeyRound, Sparkles, Wrench } from "lucide-react";
import { formatPrice } from "@/lib/bootcamp-format";
import type { Course } from "@/lib/courses";
import { CATEGORY_LABEL, type ProductCategory, type PublicProduct } from "@/lib/product-types";
import { deliveryText, productImageUrl } from "@/lib/product-media";
import { Shell } from "./Chrome";
import { BuyButton } from "./BuyProduct";
import { CourseCard } from "./CourseCard";
import { SpydaCard } from "./SpydaCard";

type Tab = "all" | ProductCategory | "skills";
const TABS: Tab[] = ["all", "spyda", "prompts", "skills", "tools"];
const ICONS = { spyda: KeyRound, prompts: Sparkles, skills: GraduationCap, tools: Wrench };
const EASE = [0.22, 1, 0.36, 1] as const;

function ProductCard({ product }: { product: PublicProduct }) {
  const Icon = ICONS[product.category];
  return (
    <article className={`vx-product is-${product.category}`}>
      <div className="vx-product-media">
        {product.category === "spyda" && product.creditAmount ? (
          <SpydaCard credits={product.creditAmount} />
        ) : product.hasImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={productImageUrl(product)} alt="" loading="lazy" />
        ) : (
          <span className="vx-product-blank"><Icon size={34} aria-hidden="true" /></span>
        )}
        <span className="vx-chip vx-product-chip">{CATEGORY_LABEL[product.category]}</span>
        {product.soldOut && <span className="vx-chip vx-product-sold">Sold out</span>}
      </div>
      <div className="vx-product-body">
        <h3>{product.title}</h3>
        {product.summary && <p className="vx-muted">{product.summary}</p>}
        <p className="vx-product-delivery">{deliveryText(product)}</p>
        {product.category === "spyda" && typeof product.stockCount === "number" && product.stockCount > 0 && (
          <p className={`vx-stock${product.stockCount <= 3 ? " is-low" : ""}`}>{product.stockCount} {product.stockCount === 1 ? "card" : "cards"} left</p>
        )}
        <div className="vx-course-foot">
          <div className="vx-price">
            <strong>{formatPrice(product.price)}</strong>
            {product.originalPrice ? <s>{formatPrice(product.originalPrice)}</s> : null}
          </div>
          <BuyButton product={product} />
        </div>
      </div>
    </article>
  );
}

function ShopBody({ products, courses }: { products: PublicProduct[]; courses: Course[] }) {
  const params = useSearchParams();
  const initial = TABS.includes(params.get("c") as Tab) ? (params.get("c") as Tab) : "all";
  const [tab, setTab] = useState<Tab>(initial);

  const shown = useMemo(() => (tab === "all" ? products : products.filter((p) => p.category === tab)), [products, tab]);
  const showCourses = tab === "all" || tab === "skills";
  const empty = (tab === "skills" ? courses.length === 0 : shown.length === 0 && (!showCourses || courses.length === 0));

  return (
    <>
      <div className="vx-tabs" role="group" aria-label="Shop categories">
        {TABS.map((t) => (
          <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>
            <span>{t === "all" ? "Everything" : CATEGORY_LABEL[t]}</span>
          </button>
        ))}
      </div>

      {empty ? (
        <div className="vx-empty">
          <h2>{tab === "all" ? "The shop opens soon" : `No ${CATEGORY_LABEL[tab].toLowerCase()} yet`}</h2>
          <p>New items are added regularly. Check back soon, or join the community to hear first.</p>
        </div>
      ) : (
        <>
          {tab !== "skills" && shown.length > 0 && (
            <motion.ul className="vx-product-grid" layout>
              <AnimatePresence mode="popLayout">
                {shown.map((p, i) => (
                  <motion.li key={p.id} layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.45, ease: EASE, delay: Math.min(i, 8) * 0.04 }}>
                    <ProductCard product={p} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          )}
          {showCourses && courses.length > 0 && (
            <section style={{ marginTop: tab === "skills" ? 24 : 56 }} aria-labelledby="shop-skills">
              {tab === "all" && <h2 id="shop-skills" className="vx-h2" style={{ fontSize: "clamp(26px, 1rem + 1.8vw, 40px)", marginBottom: 18 }}>AI Skills</h2>}
              <ul className="vx-course-grid">
                {courses.map((c) => <li key={c.id}><CourseCard course={c} /></li>)}
              </ul>
            </section>
          )}
        </>
      )}
    </>
  );
}

export function Shop({ products, courses }: { products: PublicProduct[]; courses: Course[] }) {
  return (
    <Shell>
      <section className="vx-wrap vx-explore-hero" aria-labelledby="shop-title">
        <h1 id="shop-title">Shop</h1>
        <p className="vx-muted" style={{ marginTop: 12, maxWidth: "56ch" }}>
          Spyda codes, prompt systems, AI skills and digital tools. Pay securely with Paystack; your purchase appears on your dashboard.
        </p>
        <Suspense fallback={null}>
          <ShopBody products={products} courses={courses} />
        </Suspense>
      </section>
    </Shell>
  );
}
