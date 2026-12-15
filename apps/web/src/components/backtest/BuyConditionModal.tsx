"use client";

import { activeConditions } from "@/lib/conditionValidation";
import { LogicHint, type Guide } from "./ConditionHint";
import { IndicatorTooltip } from "./IndicatorTooltip";
import React, { useState } from "react";
import { Check, X } from "lucide-react";
import { BacktestConditionFilter } from "@/lib/types";

interface BuyConditionModalProps {
  isOpen: boolean;
  onClose: () => void;
  guide: Guide;
  conditions: BacktestConditionFilter;
  onApplyConditions: (conditions: BacktestConditionFilter) => void;
}

export const BuyConditionModal: React.FC<BuyConditionModalProps> = ({
  isOpen,
  onClose,
  conditions,
  guide,
  onApplyConditions,
}) => {
  const [local, setLocal] = useState<BacktestConditionFilter>({ ...conditions });
  if (!isOpen) return null;
  const selected = activeConditions(local, "buy");
  const count = selected.length;

  const handleApply = () => {
    onApplyConditions({
      ...local,
      // Đồng bộ các flag tương thích ngược và khởi tạo giá trị dải chuẩn DNSE
      foreign_net_buy: Boolean(local.foreign_net_val || local.foreign_net_buy),
      prop_net_buy: Boolean(local.prop_net_val || local.prop_net_buy),
      vol_spike_period: local.vol_spike_period || 10,
      min_vol_spike_pct: local.min_vol_spike_pct ?? -100,
      max_vol_spike_pct: local.max_vol_spike_pct ?? 19900,
      min_pb: local.min_pb ?? (local.use_pb ? 0.11 : undefined),
      max_pb: local.max_pb ?? (local.use_pb ? 1.07 : undefined),
      min_pe: local.min_pe ?? (local.use_pe ? -13.11 : undefined),
      max_pe: local.max_pe ?? (local.use_pe ? 96.53 : undefined),
      min_stock_price: local.min_stock_price ?? (local.use_stock_price ? 0.0 : undefined),
      max_stock_price: local.max_stock_price ?? (local.use_stock_price ? 1358.7 : undefined),
      min_market_cap: local.min_market_cap ?? (local.use_market_cap ? 0 : undefined),
      max_market_cap: local.max_market_cap ?? (local.use_market_cap ? 500000 : undefined),
      avg_trading_val_period: local.avg_trading_val_period || 10,
      min_avg_trading_val: local.min_avg_trading_val ?? (local.use_avg_trading_val ? 0 : undefined),
      max_avg_trading_val: local.max_avg_trading_val ?? (local.use_avg_trading_val ? 7028 : undefined),
      ma_left: local.ma_left || "MA 10",
      ma_operator: local.ma_operator || "Cắt lên",
      ma_right: local.ma_right || "MA 20",
      rsi_min: local.rsi_min ?? (local.use_rsi ? 0.0 : undefined),
      rsi_max: local.rsi_max ?? (local.use_rsi ? (conditions.use_rsi ? local.rsi_threshold ?? 45 : 100) : undefined),
      price_t0_field: local.price_t0_field || "Giá đóng cửa T0",
      price_t0_operator: local.price_t0_operator || ">",
      price_t1_field: local.price_t1_field || "Giá đóng cửa T-1",
      min_growth_rev_latest: local.min_growth_rev_latest ?? (local.growth_rev_latest ? -67 : undefined),
      max_growth_rev_latest: local.max_growth_rev_latest ?? (local.growth_rev_latest ? 175 : undefined),
      min_growth_np_latest: local.min_growth_np_latest ?? (local.growth_np_latest ? -307 : undefined),
      max_growth_np_latest: local.max_growth_np_latest ?? (local.growth_np_latest ? 628 : undefined),
      min_growth_eps: local.min_growth_eps ?? (local.growth_eps ? -255 : undefined),
      max_growth_eps: local.max_growth_eps ?? (local.growth_eps ? 311 : undefined),
      min_growth_np_prev: local.min_growth_np_prev ?? (local.growth_np_prev ? -307 : undefined),
      max_growth_np_prev: local.max_growth_np_prev ?? (local.growth_np_prev ? 628 : undefined),
      min_growth_rev_prev: local.min_growth_rev_prev ?? (local.growth_rev_prev ? -67 : undefined),
      max_growth_rev_prev: local.max_growth_rev_prev ?? (local.growth_rev_prev ? 175 : undefined),
      min_growth_rev_ttm: local.min_growth_rev_ttm ?? (local.growth_rev_ttm ? -53 : undefined),
      max_growth_rev_ttm: local.max_growth_rev_ttm ?? (local.growth_rev_ttm ? 102 : undefined),
      min_growth_np_ttm: local.min_growth_np_ttm ?? (local.growth_np_ttm ? -263 : undefined),
      max_growth_np_ttm: local.max_growth_np_ttm ?? (local.growth_np_ttm ? 351 : undefined),
      min_roa: local.min_roa ?? (local.use_roa ? -5.74 : undefined),
      max_roa: local.max_roa ?? (local.use_roa ? 18.7 : undefined),
      min_roe: local.min_roe ?? (local.use_roe ? -11.04 : undefined),
      max_roe: local.max_roe ?? (local.use_roe ? 33.38 : undefined),
      min_ps: local.min_ps ?? (local.use_ps ? 0.08 : undefined),
      max_ps: local.max_ps ?? (local.use_ps ? 7.54 : undefined),
      min_eps: local.min_eps ?? (local.use_eps ? -1274 : undefined),
      max_eps: local.max_eps ?? (local.use_eps ? 6743 : undefined),
      min_adx: local.min_adx ?? (local.use_adx ? 0.0 : undefined),
      max_adx: local.max_adx ?? (local.use_adx ? 100.0 : undefined),
      min_rs: local.min_rs ?? (local.use_rs ? 0.0 : undefined),
      max_rs: local.max_rs ?? (local.use_rs ? 99.93 : undefined),
      ema_left: local.ema_left || "EMA 10",
      ema_operator: local.ema_operator || "Cắt lên",
      ema_right: local.ema_right || "EMA 20",
      macd_operator: local.macd_operator || "Cắt lên",
      macd_target: local.macd_target || "Đường tín hiệu",
      price_cross_operator: local.price_cross_operator || "Cắt lên",
      price_cross_target: local.price_cross_target || "MA 10",
      min_foreign_val: local.min_foreign_val ?? (local.foreign_net_val ? 0 : undefined),
      max_foreign_val: local.max_foreign_val ?? (local.foreign_net_val ? 9817 : undefined),
      min_foreign_vol: local.min_foreign_vol ?? (local.foreign_net_vol ? 0 : undefined),
      max_foreign_vol: local.max_foreign_vol ?? (local.foreign_net_vol ? 300.0 : undefined),
      min_prop_val: local.min_prop_val ?? (local.prop_net_val ? 0 : undefined),
      max_prop_val: local.max_prop_val ?? (local.prop_net_val ? 48633 : undefined),
      min_prop_vol: local.min_prop_vol ?? (local.prop_net_vol ? 0 : undefined),
      max_prop_vol: local.max_prop_vol ?? (local.prop_net_vol ? 50.0 : undefined),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm animate-fade-in">
      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col rounded-2xl border border-slate-800 bg-[#0f172a] shadow-2xl overflow-hidden">
        {/* Header Chuẩn DNSE */}
        <div className="flex items-center justify-between border-b border-slate-800/80 px-6 py-4 bg-slate-900/50">
          <h3 className="text-base font-bold text-slate-100">Thêm điều kiện Mua</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body: Chuẩn 5 nhóm điều kiện DNSE */}
        <div data-condition-list className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-xs text-slate-300">
          {/* Thanh chọn logic kết nối điều kiện: VÀ (AND) vs HOẶC (OR) chuẩn DNSE */}
          <div className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-950/80 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-200">Logic kết nối điều kiện:</span>
              <LogicHint side="buy" conditions={local} guide={guide} />
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-1 border border-slate-800">
              <button
                type="button"
                onClick={() => setLocal({ ...local, condition_logic: "AND" })}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  (!local.condition_logic || local.condition_logic === "AND")
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                VÀ (AND)
              </button>
              <button
                type="button"
                onClick={() => setLocal({ ...local, condition_logic: "OR" })}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  local.condition_logic === "OR"
                    ? "bg-amber-400 text-slate-950"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                HOẶC (OR)
              </button>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-100 mb-4">Điều kiện Cổ phiếu</h4>

            {/* NHÓM 1: Thông tin Cổ phiếu */}
            <div className="mb-6 space-y-2.5">
              <h5 className="text-xs font-semibold text-slate-400">Thông tin Cổ phiếu</h5>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {/* 1. Giá cổ phiếu */}
                <IndicatorTooltip indicator="use_stock_price">
                  <label className="flex items-center gap-2.5 cursor-pointer text-slate-300 hover:text-slate-100 select-none">
                    <input
                      type="checkbox"
                      checked={selected.includes("use_stock_price")}
                      onChange={(e) => setLocal({ ...local, use_stock_price: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700"
                    />
                    <span>Giá cổ phiếu</span>
                  </label>
                </IndicatorTooltip>

                {/* 2. Vốn hóa (Tỷ) */}
                <IndicatorTooltip indicator="use_market_cap">
                  <label className="flex items-center gap-2.5 cursor-not-allowed text-slate-500 opacity-50 select-none">
                    <input
                      type="checkbox"
                      disabled
                      checked={selected.includes("use_market_cap")}
                      onChange={(e) => setLocal({ ...local, use_market_cap: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700 cursor-not-allowed"
                    />
                    <span>
                      Vốn hóa (Tỷ)
                      <span className="ml-1.5 text-[10px] text-amber-400/90">(Chưa có dữ liệu lịch sử)</span>
                    </span>
                  </label>
                </IndicatorTooltip>

                {/* 3. GTGD trung bình (Tỷ) */}
                <IndicatorTooltip indicator="use_avg_trading_val">
                  <label className="flex items-center gap-2.5 cursor-pointer text-slate-300 hover:text-slate-100 select-none">
                    <input
                      type="checkbox"
                      checked={selected.includes("use_avg_trading_val")}
                      onChange={(e) => setLocal({ ...local, use_avg_trading_val: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700"
                    />
                    <span>GTGD trung bình (Tỷ)</span>
                  </label>
                </IndicatorTooltip>

                {/* 4. %KLGD đột biến */}
                <IndicatorTooltip indicator="use_volume_spike">
                  <label className="flex items-center gap-2.5 cursor-pointer text-slate-300 hover:text-slate-100 select-none">
                    <input
                      type="checkbox"
                      checked={selected.includes("use_volume_spike")}
                      onChange={(e) => setLocal({ ...local, use_volume_spike: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700"
                    />
                    <span>%KLGD đột biến</span>
                  </label>
                </IndicatorTooltip>
              </div>
            </div>

            {/* NHÓM 2: Chỉ số kỹ thuật Cổ phiếu */}
            <div className="mb-6 space-y-2.5">
              <h5 className="text-xs font-semibold text-slate-400">Chỉ số kỹ thuật Cổ phiếu</h5>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {/* 1. MA */}
                <IndicatorTooltip indicator="use_ma">
                  <label className="flex items-center gap-2.5 cursor-pointer text-slate-300 hover:text-slate-100 select-none">
                    <input
                      type="checkbox"
                      checked={selected.includes("use_ma")}
                      onChange={(e) => setLocal({ ...local, use_ma: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700"
                    />
                    <span>MA</span>
                  </label>
                </IndicatorTooltip>

                {/* 2. ADX (14) */}
                <IndicatorTooltip indicator="use_adx">
                  <label className="flex items-center gap-2.5 cursor-pointer text-slate-300 hover:text-slate-100 select-none">
                    <input
                      type="checkbox"
                      checked={selected.includes("use_adx")}
                      onChange={(e) => setLocal({ ...local, use_adx: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700"
                    />
                    <span>ADX (14)</span>
                  </label>
                </IndicatorTooltip>

                {/* 3. RS */}
                <div className="relative">
                  <IndicatorTooltip indicator="use_rs">
                    <label
                      className="flex items-center gap-2.5 cursor-pointer text-slate-300 hover:text-slate-100 select-none"
                    >
                      <input
                        type="checkbox"
                        checked={selected.includes("use_rs")}
                        onChange={(e) => setLocal({ ...local, use_rs: e.target.checked })}
                        className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700"
                      />
                      <span>RS</span>
                    </label>
                  </IndicatorTooltip>


                </div>

                {/* 4. RSI (14) */}
                <IndicatorTooltip indicator="use_rsi">
                  <label className="flex items-center gap-2.5 cursor-pointer text-slate-300 hover:text-slate-100 select-none">
                    <input
                      type="checkbox"
                      checked={selected.includes("use_rsi")}
                      onChange={(e) => setLocal({ ...local, use_rsi: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700"
                    />
                    <span>RSI (14)</span>
                  </label>
                </IndicatorTooltip>

                {/* 5. Giá T0 so với giá T-1 */}
                <IndicatorTooltip indicator="use_price_increase">
                  <label className="flex items-center gap-2.5 cursor-pointer text-slate-300 hover:text-slate-100 select-none">
                    <input
                      type="checkbox"
                      checked={selected.includes("use_price_increase")}
                      onChange={(e) => setLocal({ ...local, use_price_increase: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700"
                    />
                    <span>Giá T0 so với giá T-1</span>
                  </label>
                </IndicatorTooltip>

                {/* 6. Giá cắt đường MA/EMA/BB */}
                <IndicatorTooltip indicator="use_price_cross">
                  <label className="flex items-center gap-2.5 cursor-pointer text-slate-300 hover:text-slate-100 select-none">
                    <input
                      type="checkbox"
                      checked={selected.includes("use_price_cross")}
                      onChange={(e) =>
                        setLocal({
                          ...local,
                          use_price_cross: e.target.checked,
                        })
                      }
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700"
                    />
                    <span>Giá cắt đường MA/EMA/BB</span>
                  </label>
                </IndicatorTooltip>

                {/* 7. EMA */}
                <IndicatorTooltip indicator="use_ema">
                  <label className="flex items-center gap-2.5 cursor-pointer text-slate-300 hover:text-slate-100 select-none">
                    <input
                      type="checkbox"
                      checked={selected.includes("use_ema")}
                      onChange={(e) => setLocal({ ...local, use_ema: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700"
                    />
                    <span>EMA</span>
                  </label>
                </IndicatorTooltip>

                {/* 8. MACD (12,26,9) */}
                <IndicatorTooltip indicator="use_macd">
                  <label className="flex items-center gap-2.5 cursor-pointer text-slate-300 hover:text-slate-100 select-none">
                    <input
                      type="checkbox"
                      checked={selected.includes("use_macd")}
                      onChange={(e) => setLocal({ ...local, use_macd: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700"
                    />
                    <span>MACD (12,26,9)</span>
                  </label>
                </IndicatorTooltip>

                {/* 9. Bollinger Bands (20, 2) */}
                <IndicatorTooltip indicator="use_bb">
                  <label className="flex items-center gap-2.5 cursor-pointer text-slate-300 hover:text-slate-100 select-none">
                    <input
                      type="checkbox"
                      checked={selected.includes("use_bb")}
                      onChange={(e) => setLocal({ ...local, use_bb: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700"
                    />
                    <span>Bollinger Bands (20, 2)</span>
                  </label>
                </IndicatorTooltip>
              </div>
            </div>

            {/* NHÓM 3: Kết quả kinh doanh */}
            <div className="mb-6 space-y-2.5">
              <div className="flex items-center gap-2">
                <h5 className="text-xs font-semibold text-slate-400">Kết quả kinh doanh</h5>
                <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-400 border border-amber-500/20">
                  Chưa có dữ liệu lịch sử
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {/* 1. Tăng trưởng doanh thu quý gần nhất (YoY) */}
                <IndicatorTooltip indicator="growth_rev_latest">
                  <label className="flex items-center gap-2.5 cursor-not-allowed text-slate-500 opacity-50 select-none">
                    <input
                      type="checkbox"
                      disabled
                      checked={selected.includes("growth_rev_latest")}
                      onChange={(e) => setLocal({ ...local, growth_rev_latest: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700 cursor-not-allowed"
                    />
                    <span>Tăng trưởng doanh thu quý gần nhất (YoY)</span>
                  </label>
                </IndicatorTooltip>

                {/* 2. Tăng trưởng doanh thu quý liền trước (YoY) */}
                <IndicatorTooltip indicator="growth_rev_prev">
                  <label className="flex items-center gap-2.5 cursor-not-allowed text-slate-500 opacity-50 select-none">
                    <input
                      type="checkbox"
                      disabled
                      checked={selected.includes("growth_rev_prev")}
                      onChange={(e) => setLocal({ ...local, growth_rev_prev: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700 cursor-not-allowed"
                    />
                    <span>Tăng trưởng doanh thu quý liền trước (YoY)</span>
                  </label>
                </IndicatorTooltip>

                {/* 3. Tăng trưởng doanh thu quý trượt 12 tháng (YoY) */}
                <IndicatorTooltip indicator="growth_rev_ttm">
                  <label className="flex items-center gap-2.5 cursor-not-allowed text-slate-500 opacity-50 select-none">
                    <input
                      type="checkbox"
                      disabled
                      checked={selected.includes("growth_rev_ttm")}
                      onChange={(e) => setLocal({ ...local, growth_rev_ttm: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700 cursor-not-allowed"
                    />
                    <span className="border-b border-dotted border-slate-600">
                      Tăng trưởng doanh thu quý trượt 12 tháng (YoY)
                    </span>
                  </label>
                </IndicatorTooltip>

                {/* 4. Tăng trưởng LNST quý gần nhất (YoY) */}
                <IndicatorTooltip indicator="growth_np_latest">
                  <label className="flex items-center gap-2.5 cursor-not-allowed text-slate-500 opacity-50 select-none">
                    <input
                      type="checkbox"
                      disabled
                      checked={selected.includes("growth_np_latest")}
                      onChange={(e) => setLocal({ ...local, growth_np_latest: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700 cursor-not-allowed"
                    />
                    <span>Tăng trưởng LNST quý gần nhất (YoY)</span>
                  </label>
                </IndicatorTooltip>

                {/* 5. Tăng trưởng LNST quý liền trước (YoY) */}
                <IndicatorTooltip indicator="growth_np_prev">
                  <label className="flex items-center gap-2.5 cursor-not-allowed text-slate-500 opacity-50 select-none">
                    <input
                      type="checkbox"
                      disabled
                      checked={selected.includes("growth_np_prev")}
                      onChange={(e) => setLocal({ ...local, growth_np_prev: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700 cursor-not-allowed"
                    />
                    <span>Tăng trưởng LNST quý liền trước (YoY)</span>
                  </label>
                </IndicatorTooltip>

                {/* 6. Tăng trưởng LNST quý trượt 12 tháng (YoY) */}
                <IndicatorTooltip indicator="growth_np_ttm">
                  <label className="flex items-center gap-2.5 cursor-not-allowed text-slate-500 opacity-50 select-none">
                    <input
                      type="checkbox"
                      disabled
                      checked={selected.includes("growth_np_ttm")}
                      onChange={(e) => setLocal({ ...local, growth_np_ttm: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700 cursor-not-allowed"
                    />
                    <span className="border-b border-dotted border-slate-600">
                      Tăng trưởng LNST quý trượt 12 tháng (YoY)
                    </span>
                  </label>
                </IndicatorTooltip>
              </div>
            </div>

            {/* NHÓM 4: Định giá */}
            <div className="mb-6 space-y-2.5">
              <div className="flex items-center gap-2">
                <h5 className="text-xs font-semibold text-slate-400">Định giá</h5>
                <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-400 border border-amber-500/20">
                  Chưa có dữ liệu lịch sử
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {/* 1. P/E */}
                <IndicatorTooltip indicator="use_pe">
                  <label className="flex items-center gap-2.5 cursor-not-allowed text-slate-500 opacity-50 select-none">
                    <input
                      type="checkbox"
                      disabled
                      checked={selected.includes("use_pe")}
                      onChange={(e) =>
                        setLocal({
                          ...local,
                          use_pe: e.target.checked,
                          max_pe: e.target.checked ? 18.0 : null,
                        })
                      }
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700 cursor-not-allowed"
                    />
                    <span>P/E</span>
                  </label>
                </IndicatorTooltip>

                {/* 2. P/B */}
                <IndicatorTooltip indicator="use_pb">
                  <label className="flex items-center gap-2.5 cursor-not-allowed text-slate-500 opacity-50 select-none">
                    <input
                      type="checkbox"
                      disabled
                      checked={selected.includes("use_pb")}
                      onChange={(e) =>
                        setLocal({
                          ...local,
                          use_pb: e.target.checked,
                          max_pb: e.target.checked ? 2.5 : null,
                        })
                      }
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700 cursor-not-allowed"
                    />
                    <span>P/B</span>
                  </label>
                </IndicatorTooltip>

                {/* 3. P/S */}
                <IndicatorTooltip indicator="use_ps">
                  <label className="flex items-center gap-2.5 cursor-not-allowed text-slate-500 opacity-50 select-none">
                    <input
                      type="checkbox"
                      disabled
                      checked={selected.includes("use_ps")}
                      onChange={(e) => setLocal({ ...local, use_ps: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700 cursor-not-allowed"
                    />
                    <span>P/S</span>
                  </label>
                </IndicatorTooltip>

                {/* 4. ROA (Trượt 12 tháng) */}
                <IndicatorTooltip indicator="use_roa">
                  <label className="flex items-center gap-2.5 cursor-not-allowed text-slate-500 opacity-50 select-none">
                    <input
                      type="checkbox"
                      disabled
                      checked={selected.includes("use_roa")}
                      onChange={(e) => setLocal({ ...local, use_roa: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700 cursor-not-allowed"
                    />
                    <span>ROA (Trượt 12 tháng)</span>
                  </label>
                </IndicatorTooltip>

                {/* 5. ROE (Trượt 12 tháng) */}
                <IndicatorTooltip indicator="use_roe">
                  <label className="flex items-center gap-2.5 cursor-not-allowed text-slate-500 opacity-50 select-none">
                    <input
                      type="checkbox"
                      disabled
                      checked={selected.includes("use_roe")}
                      onChange={(e) =>
                        setLocal({
                          ...local,
                          use_roe: e.target.checked,
                          min_roe: e.target.checked ? 12.0 : null,
                        })
                      }
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700 cursor-not-allowed"
                    />
                    <span>ROE (Trượt 12 tháng)</span>
                  </label>
                </IndicatorTooltip>

                {/* 6. EPS (Trượt 12 tháng) */}
                <IndicatorTooltip indicator="use_eps">
                  <label className="flex items-center gap-2.5 cursor-not-allowed text-slate-500 opacity-50 select-none">
                    <input
                      type="checkbox"
                      disabled
                      checked={selected.includes("use_eps")}
                      onChange={(e) => setLocal({ ...local, use_eps: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700 cursor-not-allowed"
                    />
                    <span>EPS (Trượt 12 tháng)</span>
                  </label>
                </IndicatorTooltip>

                {/* 7. Tăng trưởng EPS (YoY) */}
                <IndicatorTooltip indicator="growth_eps">
                  <label className="flex items-center gap-2.5 cursor-not-allowed text-slate-500 opacity-50 select-none">
                    <input
                      type="checkbox"
                      disabled
                      checked={selected.includes("growth_eps")}
                      onChange={(e) => setLocal({ ...local, growth_eps: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700 cursor-not-allowed"
                    />
                    <span>Tăng trưởng EPS (YoY)</span>
                  </label>
                </IndicatorTooltip>
              </div>
            </div>

            {/* NHÓM 5: Dòng tiền Cổ phiếu */}
            <div className="mb-2 space-y-2.5">
              <div className="flex items-center gap-2">
                <h5 className="text-xs font-semibold text-slate-400">Dòng tiền Cổ phiếu</h5>
                <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-400 border border-amber-500/20">
                  Chưa có dữ liệu lịch sử
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {/* 1. GTGD nước ngoài mua ròng (Tỷ) */}
                <IndicatorTooltip indicator="foreign_net_val">
                  <label className="flex items-center gap-2.5 cursor-not-allowed text-slate-500 opacity-50 select-none">
                    <input
                      type="checkbox"
                      disabled
                      checked={selected.includes("foreign_net_val")}
                      onChange={(e) =>
                        setLocal({
                          ...local,
                          foreign_net_val: e.target.checked,
                          foreign_net_buy: e.target.checked,
                        })
                      }
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700 cursor-not-allowed"
                    />
                    <span>GTGD nước ngoài mua ròng (Tỷ)</span>
                  </label>
                </IndicatorTooltip>

                {/* 2. KLGD nước ngoài mua ròng */}
                <IndicatorTooltip indicator="foreign_net_vol">
                  <label className="flex items-center gap-2.5 cursor-not-allowed text-slate-500 opacity-50 select-none">
                    <input
                      type="checkbox"
                      disabled
                      checked={selected.includes("foreign_net_vol")}
                      onChange={(e) => setLocal({ ...local, foreign_net_vol: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700 cursor-not-allowed"
                    />
                    <span>KLGD nước ngoài mua ròng</span>
                  </label>
                </IndicatorTooltip>

                {/* 3. GTGD tự doanh mua ròng (Tỷ) */}
                <IndicatorTooltip indicator="prop_net_val">
                  <label className="flex items-center gap-2.5 cursor-not-allowed text-slate-500 opacity-50 select-none">
                    <input
                      type="checkbox"
                      disabled
                      checked={selected.includes("prop_net_val")}
                      onChange={(e) =>
                        setLocal({
                          ...local,
                          prop_net_val: e.target.checked,
                          prop_net_buy: e.target.checked,
                        })
                      }
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700 cursor-not-allowed"
                    />
                    <span>GTGD tự doanh mua ròng (Tỷ)</span>
                  </label>
                </IndicatorTooltip>

                {/* 4. KLGD tự doanh mua ròng */}
                <IndicatorTooltip indicator="prop_net_vol">
                  <label className="flex items-center gap-2.5 cursor-not-allowed text-slate-500 opacity-50 select-none">
                    <input
                      type="checkbox"
                      disabled
                      checked={selected.includes("prop_net_vol")}
                      onChange={(e) => setLocal({ ...local, prop_net_vol: e.target.checked })}
                      className="accent-emerald-500 rounded h-4 w-4 bg-slate-950 border-slate-700 cursor-not-allowed"
                    />
                    <span>KLGD tự doanh mua ròng</span>
                  </label>
                </IndicatorTooltip>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Chuẩn DNSE: Nút xanh Áp dụng điều kiện Mua */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-800/80 px-6 py-4 bg-slate-900/50">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="flex items-center gap-2 rounded-md bg-emerald-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
          >
            <Check className="h-4 w-4" />
            <span>Áp dụng điều kiện Mua{count > 0 ? ` (${count})` : ""}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
