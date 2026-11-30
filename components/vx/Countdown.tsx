"use client";

import { useEffect, useState } from "react";

/** Days / hours / minutes until a YYYY-MM-DD date (start of day, Lagos time). Renders on the client only. */
export function useCountdown(date?: string) {
  const [left, setLeft] = useState<{ d: number; h: number; m: number } | null>(null);
  useEffect(() => {
    if (!date) return;
    const target = Date.parse(`${date}T09:00:00+01:00`);
    const tick = () => {
      const ms = Math.max(0, target - Date.now());
      setLeft({ d: Math.floor(ms / 86_400_000), h: Math.floor(ms / 3_600_000) % 24, m: Math.floor(ms / 60_000) % 60 });
    };
    tick();
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, [date]);
  return left;
}

export function CountdownPill({ date, label = "Starts in" }: { date?: string; label?: string }) {
  const left = useCountdown(date);
  if (!date || !left) return null;
  return (
    <div className="vx-countdown" role="timer" aria-label={`${label} ${left.d} days ${left.h} hours ${left.m} minutes`}>
      <small>{label}</small>
      <div><b>{left.d}</b><span>Days</span></div>
      <div><b>{left.h}</b><span>Hours</span></div>
      <div><b>{left.m}</b><span>Mins</span></div>
    </div>
  );
}

export function MiniCountdown({ date }: { date: string }) {
  const left = useCountdown(date);
  if (!left) return null;
  if (left.d === 0 && left.h === 0 && left.m === 0) return <p className="vx-success">Your course has started.</p>;
  return (
    <div className="vx-mini-count" role="timer" aria-label={`Starts in ${left.d} days ${left.h} hours ${left.m} minutes`}>
      <div><b>{left.d}</b><span>Days</span></div>
      <div><b>{left.h}</b><span>Hours</span></div>
      <div><b>{left.m}</b><span>Mins</span></div>
    </div>
  );
}
