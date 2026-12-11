"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Lock, RefreshCw, Ticket, X } from "lucide-react";
import { StripeLink, useStripeNav } from "@/components/StripeTransition";
import type { Course } from "@/lib/courses";
import { isBuyable } from "@/lib/courses";
import { formatPrice, formatStartDate } from "@/lib/bootcamp-format";
import { useMe } from "./Chrome";

/**
 * "Get course" button. Signed-out visitors go to sign in first and come back
 * with ?buy=<courseId>, which reopens the payment sheet automatically.
 */
type Props = { course: Course; label?: string; className?: string };

export function GetCourseButton(props: Props) {
  const { label = "Get course", className = "vx-btn vx-btn-yellow" } = props;
  return (
    <Suspense fallback={<button type="button" className={className} disabled>{label}</button>}>
      <GetCourseInner {...props} />
    </Suspense>
  );
}

function GetCourseInner({ course, label = "Get course", className = "vx-btn vx-btn-yellow" }: Props) {
  const me = useMe();
  const go = useStripeNav();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const buyable = isBuyable(course);

  useEffect(() => {
    if (me && params.get("buy") === course.id) setOpen(true);
  }, [me, params, course.id]);

  const onClick = () => {
    if (me === undefined) return; // still checking
    if (!me) {
      go(`/signin?next=${encodeURIComponent(`${pathname}?buy=${course.id}`)}`);
      return;
    }
    setOpen(true);
  };

  return (
    <>
      <button type="button" className={className} onClick={onClick} disabled={!buyable}>
        {buyable ? label : "Fully booked"}
      </button>
      <AnimatePresence>
        {open && me && <CheckoutSheet course={course} email={me.email} onClose={() => setOpen(false)} />}
      </AnimatePresence>
    </>
  );
}

function CheckoutSheet({ course, email, onClose }: { course: Course; email: string; onClose: () => void }) {
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const go = useStripeNav();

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
      const res = await fetch("/api/courses/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: course.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start the payment.");
      if (data.authorizationUrl) {
        window.location.href = data.authorizationUrl; // Paystack's secure page
        return;
      }
      go(data.redirect || "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the payment.");
      setPaying(false);
    }
  };

  const free = course.price === 0;

  return (
    <>
      <motion.div className="vx-sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !paying && onClose()} />
      <motion.div
        className="vx-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        initial={{ opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 60 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="vx-sheet-grab" aria-hidden="true" />
        <div className="vx-sheet-body">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
            <div>
              <span className="vx-eyebrow is-yellow">Payment details</span>
              <h2 id="checkout-title" style={{ marginTop: 8 }}>{course.title}</h2>
            </div>
            <button type="button" className="vx-icon-btn" onClick={onClose} disabled={paying} aria-label="Close">
              <X size={18} />
            </button>
          </div>

          {course.summary && <p className="vx-muted">{course.summary}</p>}

          <dl className="vx-summary">
            <div><dt>Starts</dt><dd>{formatStartDate(course.startDate)}</dd></div>
            {course.duration && <div><dt>Duration</dt><dd>{course.duration}</dd></div>}
            {course.schedule && <div><dt>Classes</dt><dd>{course.schedule}</dd></div>}
            {course.format && <div><dt>Where</dt><dd>{course.format}</dd></div>}
            <div><dt>Receipt to</dt><dd>{email}</dd></div>
            {course.originalPrice ? <div><dt>Usual price</dt><dd><s>{formatPrice(course.originalPrice)}</s></dd></div> : null}
            <div className="is-total"><dt>Total</dt><dd>{formatPrice(course.price)}</dd></div>
          </dl>

          <p className="vx-muted" style={{ fontSize: 13.5 }}>
            After paying you land on your dashboard, where you&rsquo;ll find the waiting room for this course and what happens next.
          </p>

          {error && <p className="vx-error" role="alert">{error}</p>}

          <button type="button" className="vx-btn vx-btn-yellow vx-btn-block" onClick={pay} disabled={paying}>
            {paying ? <RefreshCw size={18} className="spin" aria-hidden="true" /> : null}
            {paying ? "Opening secure checkout…" : free ? "Enrol for free" : `Pay ${formatPrice(course.price)}`}
          </button>
          {!free && (
            <>
              <p className="vx-secure"><Lock size={13} aria-hidden="true" /> Secured by Paystack. Card, bank transfer and USSD.</p>
              <StripeLink href="/dashboard?redeem=1" className="vx-redeem-link"><Ticket size={14} aria-hidden="true" /> Paid a Vigency admin directly? Redeem your code</StripeLink>
            </>
          )}
        </div>
      </motion.div>
    </>
  );
}
