"use client";

import { motion } from "framer-motion";
import { ArrowLeft, Check, Sparkles, Download } from "lucide-react";
import { StripeLink } from "@/components/StripeTransition";
import { formatPrice } from "@/lib/bootcamp-format";
import { SPYDA_KIND_HINT, SPYDA_KIND_LABEL, type PublicProduct } from "@/lib/product-types";
import { Shell } from "./Chrome";
import { BuyButton } from "./BuyProduct";
import { AnimatedSpydaCard } from "./SpydaCard";

const EASE = [0.22, 1, 0.36, 1] as const;

/** One Spyda card: the animated card, what its credits can do, and Buy. */
export function SpydaCardPage({ card }: { card: PublicProduct }) {
  const kind = card.creditKind ?? "ai";
  const left = card.stockCount ?? 0;
  const out = card.soldOut || left === 0;
  const Icon = kind === "ai" ? Sparkles : Download;
  const uses = card.uses?.length ? card.uses : [SPYDA_KIND_HINT[kind]];

  return (
    <Shell>
      <div className="vx-wrap" style={{ paddingTop: 10 }}>
        <StripeLink href="/shop?c=spyda" className="vx-chip"><ArrowLeft size={14} aria-hidden="true" /> Spyda Cards</StripeLink>
      </div>
      <article className="vx-wrap vx-card-page" aria-labelledby="card-title">
        <div className="vx-card-page-visual">
          <AnimatedSpydaCard credits={card.creditAmount ?? 0} kind={kind} />
        </div>

        <motion.div className="vx-card-page-info" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: EASE, delay: 0.1 }}>
          <span className="vx-chip is-yellow" style={{ justifySelf: "start" }}><Icon size={14} aria-hidden="true" /> {SPYDA_KIND_LABEL[kind]}</span>
          <h1 id="card-title">{card.title}</h1>
          <p className="vx-muted">{card.summary || SPYDA_KIND_HINT[kind]}</p>

          <section className="vx-card" aria-labelledby="uses-title">
            <h2 id="uses-title">What you can do with these credits</h2>
            <ul className="vx-uses">
              {uses.map((u) => (
                <li key={u}>
                  <span aria-hidden="true"><Check size={16} /></span>
                  <span>{u}</span>
                </li>
              ))}
            </ul>
            {card.description && <p className="vx-muted" style={{ marginTop: 14, whiteSpace: "pre-line" }}>{card.description}</p>}
          </section>

          <div className="vx-buy">
            <div className="vx-buy-price">
              <strong>{formatPrice(card.price)}</strong>
              {card.originalPrice ? <s>{formatPrice(card.originalPrice)}</s> : null}
            </div>
            <small>
              {(card.creditAmount ?? 0).toLocaleString()} {kind === "ai" ? "AI credits" : "download credits"} ·{" "}
              {out ? "Sold out" : left <= 3 ? `Only ${left} left` : `${left} cards left`}
            </small>
            <BuyButton product={card} className="vx-btn vx-btn-yellow vx-btn-block" />
          </div>

          <section className="vx-card" aria-labelledby="how-title">
            <h2 id="how-title">How it works</h2>
            <ol className="vx-steps">
              <li>Buy the card securely with Paystack.</li>
              <li>Open your dashboard and scratch the card to reveal your Spyda code.</li>
              <li>In Spyda, go to your wallet and redeem the code to add the credits.</li>
            </ol>
          </section>
        </motion.div>
      </article>
    </Shell>
  );
}
