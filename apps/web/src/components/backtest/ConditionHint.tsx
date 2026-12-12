"use client";

import { Info } from "lucide-react";
import type { ReactNode } from "react";
import { conditionHint, ignoredRange } from "@/lib/conditionHints";
import { indicatorHelp } from "@/lib/indicatorHelp";
import { activeConditions, risk, type Indicator, type Side } from "@/lib/conditionValidation";
import type { BacktestConditionFilter } from "@/lib/types";

export interface Guide {
  current: string | null;
  select: (id: string | null) => void;
  ai: boolean;
}
interface Group {
  side: Side;
  conditions: BacktestConditionFilter;
  guide: Guide;
}

export function LogicHint({side, conditions, guide}: Group) {
  const keys = activeConditions(conditions, side).filter(k =>
    !risk.some(r => k === r) && !(side === "sell" && ignoredRange(k, conditions)));
  if (keys.length + Number(guide.ai) < 2) return null;
  const and = (conditions.condition_logic ?? (side === "buy" ? "AND" : "OR")) === "AND";
  const text = guide.ai
    ? and ? "Tất cả điều kiện và tín hiệu AI phải cùng thỏa mãn." : "Chỉ cần một điều kiện hoặc tín hiệu AI thỏa mãn."
    : and ? "Tất cả điều kiện phải đồng thời được thỏa mãn." : "Chỉ cần ít nhất một điều kiện được thỏa mãn.";
  return <span className="block text-xs text-slate-400">{text}</span>;
}

export function ConditionHint({side, conditions, guide, indicator, className, children}: Group & {
  indicator: Indicator; className: string; children: ReactNode;
}) {
  const id = side + "-" + indicator;
  const open = guide.current === id;
  function activate(e: React.SyntheticEvent) {
    if (!(e.target as HTMLElement).closest("button")) guide.select(id);
  }
  return (
    <div
      className={`relative rounded-xl border border-slate-800/90 bg-slate-950/70 p-3.5 shadow-sm transition-all hover:border-slate-700/80 ${className}`}
      onFocus={activate}
      onPointerDown={activate}
      onChange={activate}
    >
      <button type="button" aria-expanded={open} aria-label={"Giải thích " + indicatorHelp[indicator][0]}
        className="absolute top-2.5 right-2.5 p-1 text-slate-400 hover:text-slate-200"
        onClick={() => guide.select(open ? null : id)}>
        <Info size={14} />
      </button>
      {children}
      {open && <p className="text-xs leading-5 text-slate-300">{conditionHint(indicator,conditions,side)}</p>}
    </div>
  );
}
