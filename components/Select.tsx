"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";

export type SelectOption = { value: string; label: string; hint?: string };

/**
 * Vigency's own animated dropdown (replaces the device's native <select>).
 * A button opens a floating panel with a spring; options slide in one after
 * another. Keyboard: Up/Down/Home/End to move, Enter/Space to pick, Escape to
 * close, and typing a letter jumps to the first option starting with it.
 * Pass `id` so an existing <label htmlFor={id}> still points at it.
 */
export function Select({
  id,
  value,
  onChange,
  options,
  placeholder = "Choose…",
  theme = "light",
  className = "",
  disabled = false,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  theme?: "light" | "dark";
  className?: string;
  disabled?: boolean;
}) {
  const auto = useId();
  const buttonId = id ?? `sel-${auto}`;
  const listId = `${buttonId}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const reduce = useReducedMotion();
  const selected = options.find((o) => o.value === value);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // Keep the active option in view.
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const openList = () => {
    if (disabled) return;
    const i = options.findIndex((o) => o.value === value);
    setActive(i >= 0 ? i : 0);
    setOpen(true);
    buttonRef.current?.focus(); // keyboard keeps working however it was opened
  };

  const pick = (i: number) => {
    const o = options[i];
    if (!o) return;
    onChange(o.value);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(options.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(options.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(active);
    } else if (e.key === "Tab") {
      setOpen(false);
    } else if (e.key.length === 1) {
      const now = Date.now();
      typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : "") + e.key.toLowerCase(), at: now };
      const i = options.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text));
      if (i >= 0) setActive(i);
    }
  };

  return (
    <div ref={rootRef} className={`vg-select is-${theme}${open ? " is-open" : ""} ${className}`}>
      <button
        ref={buttonRef}
        id={buttonId}
        type="button"
        className="vg-select-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
      >
        <span className={selected ? "vg-select-value" : "vg-select-placeholder"}>{selected?.label ?? placeholder}</span>
        <motion.span className="vg-select-chevron" aria-hidden="true" animate={{ rotate: open ? 180 : 0 }} transition={{ type: "spring", stiffness: 420, damping: 26 }}>
          <ChevronDown size={18} />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-labelledby={buttonId}
            className="vg-select-panel"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scaleY: 0.92, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, scaleY: 1, filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scaleY: 0.96, filter: "blur(2px)", transition: { duration: 0.14 } }}
            transition={{ type: "spring", stiffness: 520, damping: 34, mass: 0.7 }}
            style={{ transformOrigin: "top center" }}
          >
            {options.map((o, i) => {
              const isSelected = o.value === value;
              return (
                <motion.li
                  key={o.value || `opt-${i}`}
                  id={`${listId}-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={isSelected}
                  className={`vg-select-option${i === active ? " is-active" : ""}${isSelected ? " is-selected" : ""}`}
                  onPointerEnter={() => setActive(i)}
                  onClick={() => pick(i)}
                  initial={reduce ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1], delay: reduce ? 0 : Math.min(i, 10) * 0.025 }}
                >
                  {i === active && <motion.span layoutId={`${listId}-hl`} className="vg-select-highlight" transition={{ type: "spring", stiffness: 600, damping: 40 }} />}
                  <span className="vg-select-text">
                    <span>{o.label}</span>
                    {o.hint && <small>{o.hint}</small>}
                  </span>
                  <span className="vg-select-check" aria-hidden="true">{isSelected && <Check size={16} strokeWidth={2.6} />}</span>
                </motion.li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
