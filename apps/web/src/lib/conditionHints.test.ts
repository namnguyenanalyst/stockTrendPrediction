import { expect, it } from "vitest";
import { activeConditions, conditionIssue, createEmptyStrategyConditions } from "./conditionValidation";
import { conditionHint } from "./conditionHints";
import { indicatorHelp } from "./indicatorHelp";

it("creates independent drafts and requires both sides even with market filters", () => {
  const {buy,sell} = createEmptyStrategyConditions();
  expect(buy.condition_logic).toBe("AND");
  expect(sell.condition_logic).toBe("OR");
  expect(conditionIssue(buy,sell)).toContain("Mua và một điều kiện Bán");
  buy.use_ma = true;
  expect(createEmptyStrategyConditions().buy.use_ma).toBeUndefined();
  expect(conditionIssue(buy,sell)).toContain("Bán");
  expect(conditionIssue(buy,{stop_loss_pct:0})).toContain("Bán");
  expect(conditionIssue(buy,{stop_loss_pct:0.1})).toBe("");
  expect(conditionIssue({}, {use_rsi:true})).toContain("Mua");
  expect(conditionIssue(buy,{use_ma:true,market_condition:"uptrend"})).toContain("VN-Index");
  expect(conditionIssue({...buy,rsi_min:60,rsi_max:30},{use_ma:true})).toBeTruthy();
  expect(conditionIssue({use_pe:true},{use_ma:true})).toContain("chưa có dữ liệu lịch sử");
  expect(conditionIssue(buy,{foreign_net_sell_val:true})).toContain("chưa có dữ liệu lịch sử");
});

it("counts legacy aliases once and ignores inactive thresholds", () => {
  expect(activeConditions({foreign_net_buy:true,foreign_net_val:true,max_pe:18},"buy")).toEqual(["foreign_net_val"]);
  expect(activeConditions({foreign_net_sell:true,foreign_net_sell_val:true},"sell")).toEqual(["foreign_net_sell_val"]);
});

it("describes full ranges, old thresholds and custom intervals separately", () => {
  expect(conditionHint("use_rsi",{rsi_max:30},"buy")).toContain("Vùng quá bán");
  expect(conditionHint("use_rsi",{rsi_min:20,rsi_max:41},"buy")).toBe("RSI từ 20 đến 41 (gồm hai đầu).");
  expect(conditionHint("use_rsi",{rsi_threshold:35},"buy")).toContain("đến 35");
  expect(conditionHint("use_rsi",{rsi_max:100},"buy")).toContain("Mọi giá trị");
  expect(conditionHint("use_rsi",{rsi_max:100,rsi_sell_threshold:75},"sell")).toContain("≥ 75");
  expect(conditionHint("use_adx",{min_adx:0,max_adx:100},"sell")).toContain("bỏ qua");
  expect(conditionHint("use_ma",{ma_operator:"Cắt xuống"},"buy")).toContain("xuống dưới");
  expect(conditionHint("trailing_stop_pct",{trailing_stop_pct:0.05},"sell")).toContain("5%");
  expect(conditionHint("prop_net_sell_vol",{min_prop_sell_vol:1,max_prop_sell_vol:2},"sell")).toContain("triệu cổ phiếu");
  expect(Object.values(indicatorHelp).every(([title,text]) => title && text)).toBe(true);
});
