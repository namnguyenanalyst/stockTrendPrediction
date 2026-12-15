import type { BacktestConditionFilter as Filter } from "./types";

export type Side = "buy" | "sell";
const buy = [
  "use_volume_spike",
  "use_pb",
  "use_stock_price",
  "use_market_cap",
  "use_avg_trading_val",
  "use_ma",
  "use_rsi",
  "use_price_increase",
  "growth_rev_latest",
  "growth_np_latest",
  "use_pe",
  "use_roa",
  "growth_eps",
  "foreign_net_val",
  "prop_net_vol",
  "foreign_net_vol",
  "use_roe",
  "growth_np_prev",
  "growth_rev_prev",
  "use_adx",
  "use_ema",
  "use_macd",
  "use_rs",
  "growth_rev_ttm",
  "growth_np_ttm",
  "use_ps",
  "use_eps",
  "prop_net_val",
  "use_price_cross",
  "use_bb"
] as const;
const sell = [
  "use_ma",
  "use_price_cross",
  "use_rsi",
  "foreign_net_sell_val",
  "prop_net_sell_vol",
  "use_adx",
  "use_ema",
  "foreign_net_sell_vol",
  "use_rs",
  "use_macd",
  "prop_net_sell_val"
] as const;
export const risk = ["take_profit_pct", "stop_loss_pct", "trailing_stop_pct"] as const;
export type Indicator = (typeof buy | typeof sell | typeof risk)[number];

export const UNSUPPORTED_HISTORICAL_CONDITIONS: ReadonlySet<Indicator> = new Set<Indicator>([
  "use_market_cap",
  "growth_rev_latest",
  "growth_rev_prev",
  "growth_rev_ttm",
  "growth_np_latest",
  "growth_np_prev",
  "growth_np_ttm",
  "use_pe",
  "use_pb",
  "use_ps",
  "use_roa",
  "use_roe",
  "use_eps",
  "growth_eps",
  "foreign_net_val",
  "foreign_net_vol",
  "prop_net_val",
  "prop_net_vol",
  "foreign_net_sell_val",
  "foreign_net_sell_vol",
  "prop_net_sell_val",
  "prop_net_sell_vol",
]);

export function isUnsupportedHistoricalCondition(key: Indicator): boolean {
  return UNSUPPORTED_HISTORICAL_CONDITIONS.has(key);
}

export function createEmptyStrategyConditions(): Record<Side, Filter> {
  return {
    buy: { condition_logic: "AND", market_condition: "all" },
    sell: { condition_logic: "OR", market_condition: "all" },
  };
}

export function activeConditions(c: Filter, side: Side): Indicator[] {
  const flags = {
    ...c,
    foreign_net_val: c.foreign_net_val || c.foreign_net_buy,
    prop_net_val: c.prop_net_val || c.prop_net_buy,
    foreign_net_sell_val: c.foreign_net_sell_val || c.foreign_net_sell,
  };
  const list: Indicator[] = (side === "buy" ? buy : sell).filter(key => flags[key]);
  if (side === "sell") list.push(...risk.filter(key => Number.isFinite(c[key]) && Number(c[key]) > 0));
  return list;
}

export function conditionIssue(b: Filter, s: Filter) {
  if ([b,s].some(c => c.market_condition && c.market_condition !== "all"))
    return "Kiểm thử chưa hỗ trợ lọc xu hướng VN-Index. Hãy chọn Tất cả.";
  const missing = [];
  if (!activeConditions(b, "buy").length) missing.push("Mua");
  if (!activeConditions(s, "sell").length) missing.push("Bán");
  if (missing.length) return "Cần thêm ít nhất một điều kiện " + missing.join(" và một điều kiện ") + " để kiểm thử.";
  if ([...activeConditions(b, "buy"), ...activeConditions(s, "sell")].some(isUnsupportedHistoricalCondition))
    return "Một số điều kiện cơ bản/dòng tiền chưa có dữ liệu lịch sử để kiểm thử. Hãy gỡ các điều kiện này trước khi chạy.";
  if (risk.some(key => s[key] != null && (!Number.isFinite(s[key]) || Number(s[key]) < 0 || Number(s[key]) > 1)))
    return "Tỷ lệ quản trị rủi ro phải nằm trong khoảng 0–100%.";
  for (const c of [b,s]) {
    if ([c.rsi_min, c.rsi_max].some(value => value != null && (value < 0 || value > 100)))
      return "RSI phải nằm trong khoảng 0–100.";
    const fields = new Map(Object.entries(c));
    for (const [name, value] of fields) {
      const max = fields.get(name === "rsi_min" ? "rsi_max" : name.replace(/^min_/, "max_"));
      if (typeof value === "number" && (!Number.isFinite(value) || (typeof max === "number" && value > max)))
        return "Kiểm tra lại khoảng giá trị của điều kiện.";
    }
  }
  return "";
}
