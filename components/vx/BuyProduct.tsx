"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Lock, RefreshCw, Ticket, X } from "lucide-react";
import { StripeLink, useStripeNav } from "@/components/StripeTransition";
import { formatPrice } from "@/lib/bootcamp-format";
import { CATEGORY_LABEL, type PublicProduct } from "@/lib/product-types";
import { deliveryText } from "@/lib/product-media";
import { useMe } from "./Chrome";

type Props = { product: PublicProduct; className?: string };

/** "Buy" button. Signed-out visitors sign in first and come back with ?buy=<id>, which reopens the sheet. */
export function BuyButton(props: Props) {
  const className = props.className ?? "vx-btn vx-btn-yellow vx-btn-sm";
  return (
    <Suspense fallback={<button type="button" className={className} disabled>Buy</button>}>
      <Inner {...props} className={className} />
    </Suspense>
  );
}

function Inner({ product, className }: Props) {
  const me = useMe();
  const go = useStripeNav();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (me && params.get("buy") === product.id) setOpen(true);
  }, [me, params, product.id]);

  const onClick = () => {
    if (me === undefined) return;
    if (!me) {
      go(`/signin?next=${encodeURIComponent(`${pathname}?buy=${product.id}`)}`);
      return;
    }
    setOpen(true);
  };

  return (
    <>
      <button type="button" className={className} onClick={onClick} disabled={product.soldOut} aria-label={product.soldOut ? `${product.title} is sold out` : `Buy ${product.title}`}>
        {product.soldOut ? "Sold out" : "Buy"}
      </button>
      <AnimatePresence>{open && me && <Sheet product={product} email={me.email} onClose={() => setOpen(false)} />}</AnimatePresence>
    </>
  );
}

function Sheet({ product, email, onClose }: { product: PublicProduct; email: string; onClose: () => void }) {
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !paying && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose, paying]);

  const pay = async () => {
    setPaying(true);
    setError("");
    try {
      const res = await fetch("/api/shop/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.authorizationUrl) throw new Error(data.error || "Could not start the payment.");
      window.location.href = data.authorizationUrl; // Paystack's secure page
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the payment.");
      setPaying(false);
    }
  };

  return (
    <>
      <motion.div className="vx-sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !paying && onClose()} />
      <motion.div
        className="vx-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="buy-title"
        initial={{ opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 60 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="vx-sheet-grab" aria-hidden="true" />
        <div className="vx-sheet-body">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
            <div>
              <span className="vx-eyebrow is-yellow">{CATEGORY_LABEL[product.category]}</span>
              <h2 id="buy-title" style={{ marginTop: 8 }}>{product.title}</h2>
            </div>
            <button type="button" className="vx-icon-btn" onClick={onClose} disabled={paying} aria-label="Close"><X size={18} /></button>
          </div>
          {product.description ? (
            <p className="vx-muted" style={{ whiteSpace: "pre-line" }}>{product.description}</p>
          ) : product.summary ? (
            <p className="vx-muted">{product.summary}</p>
          ) : null}
          <dl className="vx-summary">
            <div><dt>How you get it</dt><dd style={{ maxWidth: "60%" }}>{deliveryText(product)}</dd></div>
            <div><dt>Receipt to</dt><dd>{email}</dd></div>
            {product.originalPrice ? <div><dt>Usual price</dt><dd><s>{formatPrice(product.originalPrice)}</s></dd></div> : null}
            <div className="is-total"><dt>Total</dt><dd>{formatPrice(product.price)}</dd></div>
          </dl>
          {error && <p className="vx-error" role="alert">{error}</p>}
          <button type="button" className="vx-btn vx-btn-yellow vx-btn-block" onClick={pay} disabled={paying}>
            {paying && <RefreshCw size={18} className="spin" aria-hidden="true" />}
            {paying ? "Opening secure checkout…" : `Pay ${formatPrice(product.price)}`}
          </button>
          <p className="vx-secure"><Lock size={13} aria-hidden="true" /> Secured by Paystack. Card, bank transfer and USSD.</p>
          <StripeLink href="/dashboard?redeem=1" className="vx-redeem-link"><Ticket size={14} aria-hidden="true" /> Paid a Vigency admin directly? Redeem your code</StripeLink>
        </div>
      </motion.div>
    </>
  );
}
