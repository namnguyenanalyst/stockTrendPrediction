import { indicatorHelp } from "./indicatorHelp";
import type { BacktestConditionFilter as Filter } from "./types";
import type { Indicator, Side } from "./conditionValidation";

const ranges = {
  use_volume_spike: ["min_vol_spike_pct", "max_vol_spike_pct"],
  use_pb: ["min_pb", "max_pb"],
  use_stock_price: ["min_stock_price", "max_stock_price"],
  use_market_cap: ["min_market_cap", "max_market_cap"],
  use_avg_trading_val: ["min_avg_trading_val", "max_avg_trading_val"],
  growth_rev_latest: ["min_growth_rev_latest", "max_growth_rev_latest"],
  growth_np_latest: ["min_growth_np_latest", "max_growth_np_latest"],
  use_pe: ["min_pe", "max_pe"],
  use_roa: ["min_roa", "max_roa"],
  growth_eps: ["min_growth_eps", "max_growth_eps"],
  foreign_net_val: ["min_foreign_val", "max_foreign_val"],
  prop_net_vol: ["min_prop_vol", "max_prop_vol"],
  foreign_net_vol: ["min_foreign_vol", "max_foreign_vol"],
  use_roe: ["min_roe", "max_roe"],
  growth_np_prev: ["min_growth_np_prev", "max_growth_np_prev"],
  growth_rev_prev: ["min_growth_rev_prev", "max_growth_rev_prev"],
  use_adx: ["min_adx", "max_adx"],
  use_rs: ["min_rs", "max_rs"],
  growth_rev_ttm: ["min_growth_rev_ttm", "max_growth_rev_ttm"],
  growth_np_ttm: ["min_growth_np_ttm", "max_growth_np_ttm"],
  use_ps: ["min_ps", "max_ps"],
  use_eps: ["min_eps", "max_eps"],
  prop_net_val: ["min_prop_val", "max_prop_val"],
  foreign_net_sell_val: ["min_foreign_sell_val", "max_foreign_sell_val"],
  prop_net_sell_vol: ["min_prop_sell_vol", "max_prop_sell_vol"],
  foreign_net_sell_vol: ["min_foreign_sell_vol", "max_foreign_sell_vol"],
  prop_net_sell_val: ["min_prop_sell_val", "max_prop_sell_val"],
} as const satisfies Partial<Record<Indicator, readonly [keyof Filter, keyof Filter]>>;

const number = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 5 });
const fmt = (n: number) => number.format(n);
const ignoredMax: Partial<Record<Indicator, number>> = {
  use_adx: 100, use_rs: 99.9, foreign_net_sell_val: 9817, foreign_net_sell_vol: 300,
  prop_net_sell_val: 48633, prop_net_sell_vol: 50,
};

export function ignoredRange(key: Indicator, c: Filter) {
  const max = ignoredMax[key];
  if (max == null || !(key in ranges)) return false;
  const [a,b] = ranges[key as keyof typeof ranges];
  return (c[a] ?? 0) <= 0 && (c[b] ?? max) >= max;
}

function compare(left: string, op: string, right: string) {
  if (op === "Cắt lên") return left + " chuyển từ dưới hoặc bằng lên trên " + right + ".";
  if (op === "Cắt xuống") return left + " chuyển từ trên hoặc bằng xuống dưới " + right + ".";
  return left + " " + op.toLowerCase() + " " + right + " trong phiên đang xét.";
}

export function conditionHint(key: Indicator, c: Filter, side: Side): string {
  const sell = side === "sell";
  switch (key) {
    case "use_rsi": {
      const low = c.rsi_min ?? 0;
      const high = c.rsi_max ?? (sell ? 100 : c.rsi_threshold || 45);
      if (low === 0 && high === 100) return sell
        ? "Toàn dải · Mô phỏng dùng ngưỡng RSI ≥ " + fmt(c.rsi_sell_threshold ?? 70) + "."
        : "Toàn dải 0–100 · Mọi giá trị RSI hợp lệ đều thỏa mãn.";
      const zone = high <= 30 ? "Vùng quá bán · " : low >= 70 ? "Vùng quá mua · " : "";
      return zone + "RSI từ " + fmt(low) + " đến " + fmt(high) + " (gồm hai đầu).";
    }
    case "use_ma": return compare(c.ma_left || "MA 10", c.ma_operator || "Cắt lên", c.ma_right || "MA 20");
    case "use_ema": return compare(c.ema_left || "EMA 10", c.ema_operator || "Cắt lên", c.ema_right || "EMA 20");
    case "use_macd": return compare("MACD", c.macd_operator || "Cắt lên", c.macd_target || "Đường tín hiệu");
    case "use_price_cross": return compare("Giá đóng cửa", c.price_cross_operator || "Cắt lên", c.price_cross_target || "MA 10");
    case "use_price_increase": return [c.price_t0_field || "Giá đóng cửa T0", c.price_t0_operator || ">", c.price_t1_field || "Giá đóng cửa T-1"].join(" ");
    case "use_bb": return sell ? "Giá đóng cửa ≥ dải trên." : "Giá đóng cửa ≤ 102% giá trị dải dưới.";
    case "take_profit_pct": return "Giá tăng ít nhất " + fmt(Number(c[key])*100) + "% so với giá mua mô phỏng.";
    case "stop_loss_pct": return "Giá giảm ít nhất " + fmt(Number(c[key])*100) + "% so với giá mua mô phỏng.";
    case "trailing_stop_pct": return "Giá giảm ít nhất " + fmt(Number(c[key])*100) + "% từ đỉnh kể từ khi mua.";
  }
  if (sell && ignoredRange(key,c)) return "Toàn dải · Mô phỏng bỏ qua bộ lọc Bán này.";
  const [a,b] = ranges[key];
  const low = c[a], high = c[b];
  const [title,description,unit] = indicatorHelp[key];
  if (low == null && high == null) return description;
  const span = low == null ? "tối đa " + fmt(high!) : high == null ? "tối thiểu " + fmt(low) : "từ " + fmt(low) + " đến " + fmt(high);
  const period = key === "use_volume_spike" ? c.vol_spike_period || 10 : key === "use_avg_trading_val" ? c.avg_trading_val_period || 10 : null;
  const label = key.startsWith("growth_") ? "Tăng trưởng so với cùng kỳ" : title;
  return label + (period ? " (" + period + " phiên)" : "") + " " + span + (unit === "%" ? "%" : unit ? " " + unit : "") + ".";
}
