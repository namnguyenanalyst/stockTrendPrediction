"use client";

import { Info } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { indicatorHelp } from "@/lib/indicatorHelp";
import type { Indicator } from "@/lib/conditionValidation";

export function IndicatorTooltip({ indicator, children }: { indicator: Indicator; children: ReactNode }) {
  const [title, text] = indicatorHelp[indicator];
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const id = useId();

  function close() {
    clearTimeout(timer.current);
    setOpen(false);
  }

  useEffect(() => () => clearTimeout(timer.current), []);
  useLayoutEffect(() => {
    if (!open) return;
    function position() {
      const box = popup.current;
      const anchor = trigger.current?.getBoundingClientRect();
      if (!box || !anchor) return;
      const left = Math.min(anchor.left, window.innerWidth - box.offsetWidth - 8);
      const panel = trigger.current?.closest("[data-condition-list]")?.getBoundingClientRect();
      const below = Math.min(window.innerHeight, panel?.bottom ?? window.innerHeight) - anchor.bottom;
      const above = anchor.top - Math.max(0, panel?.top ?? 0);
      const top = below >= box.offsetHeight + 12 || below >= above
        ? anchor.bottom + 6 : anchor.top - box.offsetHeight - 6;
      box.style.left = Math.max(8, left) + "px";
      box.style.top = Math.max(8, Math.min(top, window.innerHeight - box.offsetHeight - 8)) + "px";
    }
    function outside(e: Event) {
      if (!trigger.current?.contains(e.target as Node)) close();
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    position();
    window.addEventListener("resize", position);
    document.addEventListener("scroll", close, true);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("resize", position);
      document.removeEventListener("scroll", close, true);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={trigger} className="flex items-center gap-1 min-w-0"
      onMouseEnter={() => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(true), 350); }}
      onMouseLeave={close}
      onFocus={e => { if (e.target.matches(":focus-visible")) setOpen(true); }}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) close(); }}>
      {children}
      <button type="button" aria-label={"Giải thích " + title} aria-describedby={open ? id : undefined}
        onClick={() => { clearTimeout(timer.current); setOpen(!open); }}
        className="shrink-0 p-1 text-slate-400 hover:text-slate-200">
        <Info size={14} />
      </button>
      {open && createPortal(
        <div ref={popup} id={id} role="tooltip"
          className="pointer-events-none fixed z-[9999] w-[300px] max-w-[calc(100vw-16px)] rounded-lg border border-slate-700 bg-slate-900 p-3 text-xs leading-5 text-slate-300 motion-safe:starting:opacity-0 motion-safe:transition-opacity motion-safe:duration-150">
          <strong className="block font-semibold text-slate-100">{title}</strong>
          {text}
        </div>, document.body)}
    </div>
  );
}
