"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion, useSpring } from "framer-motion";
import { SPYDA_KIND_LABEL, type SpydaCreditKind } from "@/lib/product-types";
import { Check, Copy, Eye } from "lucide-react";

/** Premium Spyda credit card face. `children` replaces the bottom row (used for the scratch area). */
export function SpydaCard({
  credits,
  kind = "ai",
  label = "Spyda Card",
  children,
}: {
  credits: number;
  kind?: SpydaCreditKind;
  label?: string;
  children?: ReactNode;
}) {
  return (
    <div className={`vx-spyda-card is-${kind}`} role="img" aria-label={`${label}: ${credits.toLocaleString()} Spyda ${kind === "ai" ? "AI credits" : "download credits"}`}>
      <span className="vx-spyda-sheen" aria-hidden="true" />
      <span className="vx-spyda-glare" aria-hidden="true" />
      <div className="vx-spyda-top" aria-hidden="true">
        <span className="vx-spyda-brand">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 2 21 7v10l-9 5-9-5V7z" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d="M8 10.5h8v3.2L12 16l-4-2.3z" fill="currentColor" /></svg>
          {label}
        </span>
        <span className="vx-spyda-chip" />
      </div>
      <div className="vx-spyda-amount" aria-hidden="true">
        <strong>{credits.toLocaleString()}</strong>
        <span>credits</span>
      </div>
      <div className="vx-spyda-bottom">
        {children ?? (
          <span className="vx-spyda-foot" aria-hidden="true">
            <span className="vx-spyda-kind">{kind === "ai" ? "✦ " : "⇣ "}{SPYDA_KIND_LABEL[kind]}</span>
            <span>Redeem in Spyda</span>
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * The card with premium motion: it floats, a holographic shine sweeps across
 * every few seconds, and it tilts in 3D with a glare that follows the pointer.
 * Still for anyone who prefers reduced motion.
 */
export function AnimatedSpydaCard(props: Parameters<typeof SpydaCard>[0] & { delay?: number }) {
  const { delay = 0, ...card } = props;
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const rx = useSpring(0, { stiffness: 160, damping: 18 });
  const ry = useSpring(0, { stiffness: 160, damping: 18 });

  const onMove = (e: React.PointerEvent) => {
    if (reduce || e.pointerType === "touch") return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * 16);
    rx.set((0.5 - py) * 12);
    el.style.setProperty("--gx", `${px * 100}%`);
    el.style.setProperty("--gy", `${py * 100}%`);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
  };

  return (
    <div className={`vx-spyda-stage${reduce ? "" : " is-animated"}`} style={{ ["--float-delay" as string]: `${delay}s` }}>
      <motion.div
        ref={ref}
        className="vx-spyda-tilt"
        style={reduce ? undefined : { rotateX: rx, rotateY: ry }}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        initial={reduce ? false : { opacity: 0, y: 24, rotateX: 18, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay }}
      >
        <SpydaCard {...card} />
      </motion.div>
    </div>
  );
}

/**
 * Scratch-to-reveal Spyda code. Scratch with a finger or mouse; past about half
 * scratched (or with the Reveal button) the code shows fully and can be copied.
 */
export function ScratchCode({ code, credits, kind = "ai", storageKey }: { code: string; credits: number; kind?: SpydaCreditKind; storageKey: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const drawing = useRef(false);
  const moves = useRef(0);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(storageKey) === "1") setRevealed(true);
    } catch {
      /* private mode */
    }
  }, [storageKey]);

  const reveal = useCallback(() => {
    setRevealed(true);
    try {
      localStorage.setItem(storageKey, "1");
    } catch {
      /* ignore */
    }
  }, [storageKey]);

  // Paint the silver scratch layer.
  useEffect(() => {
    if (revealed) return;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const paint = () => {
      const { width, height } = wrap.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const g = ctx.createLinearGradient(0, 0, width, height);
      g.addColorStop(0, "#d7d7dc");
      g.addColorStop(0.45, "#f4f4f6");
      g.addColorStop(0.55, "#c9c9cf");
      g.addColorStop(1, "#e9e9ee");
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(0, 0, width, height, 12);
      ctx.fill();
      ctx.fillStyle = "rgba(14,14,16,0.55)";
      ctx.font = "700 13px 'Montserrat Variable', Montserrat, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Scratch here to reveal your code", width / 2, height / 2);
    };
    paint();
    window.addEventListener("resize", paint);
    return () => window.removeEventListener("resize", paint);
  }, [revealed]);

  /** Share of the strip already scratched off (sampled). */
  const clearedShare = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !canvas.width) return 0;
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let clear = 0;
    for (let i = 3; i < data.length; i += 16) if (data[i] === 0) clear++;
    return clear / (data.length / 16);
  };

  /** Scratches a continuous stroke from the last point, so fast swipes leave no gaps. */
  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const from = last.current ?? { x, y };
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(x + 0.01, y);
    ctx.stroke();
    last.current = { x, y };
    if (++moves.current % 8 === 0 && clearedShare() > 0.5) reveal();
  };

  const endStroke = () => {
    drawing.current = false;
    last.current = null;
    if (clearedShare() > 0.5) reveal();
  };

  const copy = () =>
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });

  return (
    <div className="vx-scratch">
      <SpydaCard credits={credits} kind={kind}>
        <div ref={wrapRef} className="vx-scratch-area">
          <code className={revealed ? "is-revealed" : undefined} aria-hidden={!revealed}>{code}</code>
          {!revealed && (
            <canvas
              ref={canvasRef}
              className="vx-scratch-layer"
              aria-hidden="true"
              onPointerDown={(e) => {
                drawing.current = true;
                last.current = null;
                (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
                scratchAt(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => drawing.current && scratchAt(e.clientX, e.clientY)}
              onPointerUp={endStroke}
              onPointerCancel={endStroke}
            />
          )}
        </div>
      </SpydaCard>
      <div className="vx-scratch-actions">
        {revealed ? (
          <>
            <span className="vx-sr" role="status">Your code is {code}</span>
            <button type="button" className="vx-btn vx-btn-yellow vx-btn-sm" onClick={copy}>
              {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />} {copied ? "Copied" : "Copy code"}
            </button>
            <span className="vx-muted" style={{ fontSize: 13 }}>Open Spyda, go to your wallet and redeem the code to add {credits.toLocaleString()} credits.</span>
          </>
        ) : (
          <>
            <span className="vx-muted" style={{ fontSize: 13 }}>Scratch the silver strip with your finger or mouse.</span>
            <button type="button" className="vx-link-btn" onClick={reveal}>
              <Eye size={13} aria-hidden="true" style={{ verticalAlign: "-2px", marginRight: 4 }} />Reveal without scratching
            </button>
          </>
        )}
      </div>
    </div>
  );
}
