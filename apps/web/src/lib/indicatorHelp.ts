import type { Indicator } from "./conditionValidation";

function growth(metric: string, period: string) {
  return [metric + " " + period, "So sánh " + metric.toLowerCase() + " của " + period + " với cùng kỳ năm trước (YoY). Giá trị âm biểu thị mức giảm khi kỳ gốc dương.", "%"] as const;
}

function flow(group: string, direction: string, volume = false) {
  const measure = volume ? "Khối lượng" : "Giá trị";
  const unit = volume ? "triệu cổ phiếu" : "tỷ đồng";
  const difference = direction === "mua" ? "mua trừ bán" : "bán trừ mua";
  return [measure + " " + group + " " + direction + " ròng", measure + " " + difference + " của " + group + ", tính bằng " + unit + ". Cần dữ liệu giao dịch lịch sử của nhóm này.", unit] as const;
}

export const indicatorHelp: Record<Indicator, readonly [string, string, string?]> = {
  use_stock_price: ["Giá đóng cửa", "Mức giá cuối phiên, dùng để so sánh các phiên theo cùng một mốc thời gian.", "nghìn đồng"],
  use_market_cap: ["Vốn hóa", "Giá cổ phiếu nhân với số cổ phiếu lưu hành. Dùng để so sánh quy mô thị trường của các doanh nghiệp.", "tỷ đồng"],
  use_avg_trading_val: ["Giá trị giao dịch trung bình", "Số tiền giao dịch bình quân mỗi phiên trong kỳ đã chọn. Dùng để quan sát thanh khoản.", "tỷ đồng"],
  use_volume_spike: ["Biến động khối lượng", "Chênh lệch phần trăm giữa khối lượng phiên hiện tại và mức trung bình. Mốc 0% tương ứng mức trung bình.", "%"],
  use_ma: ["Đường trung bình động (MA)", "Giá trung bình trong số phiên đã chọn. Dùng để quan sát xu hướng khi giá từng phiên biến động mạnh."],
  use_ema: ["Trung bình động hàm mũ (EMA)", "Đường trung bình ưu tiên các mức giá gần đây, giúp quan sát thay đổi gần nhất của giá."],
  use_macd: ["Hội tụ và phân kỳ trung bình động (MACD)", "Hiệu giữa hai đường EMA. So sánh với đường tín hiệu hoặc mốc 0 để quan sát thay đổi động lượng."],
  use_bb: ["Dải Bollinger", "Các dải quanh đường trung bình thay đổi theo độ biến động. Dùng để quan sát vị trí giá so với biên."],
  use_adx: ["Chỉ số định hướng trung bình (ADX)", "Đo độ mạnh của xu hướng trên thang 0–100. Chỉ số này không cho biết chiều tăng hay giảm."],
  use_rs: ["Sức mạnh giá tương đối (RS)", "Xếp hạng phân vị lợi suất 60 phiên của cổ phiếu theo chuỗi lịch sử của chính mã đó (thang 0–99,93)."],
  use_rsi: ["Chỉ số sức mạnh tương đối (RSI)", "So sánh mức tăng và giảm giá trong 14 kỳ để quan sát động lượng trên thang 0–100. Các vùng cực trị không đảm bảo đảo chiều."],
  use_price_increase: ["Giá giữa hai phiên", "T0 là phiên đang xét, T−1 là phiên liền trước. Chọn loại giá ở mỗi phiên để so sánh."],
  use_price_cross: ["Giá so với đường chỉ báo", "So sánh giá với MA, EMA hoặc dải Bollinger. Cắt qua đường là sự thay đổi vị trí giữa hai phiên."],
  use_pe: ["Giá trên lợi nhuận (P/E)", "Giá một cổ phiếu chia cho thu nhập mỗi cổ phiếu. Cần lưu ý khi lợi nhuận âm hoặc bằng 0.", "lần"],
  use_pb: ["Giá trên giá trị sổ sách (P/B)", "So sánh giá thị trường với giá trị sổ sách trên mỗi cổ phiếu. Phụ thuộc đặc điểm tài sản của doanh nghiệp.", "lần"],
  use_ps: ["Giá trên doanh thu (P/S)", "So sánh vốn hóa với doanh thu. Tỷ số này chưa phản ánh chi phí hay lợi nhuận.", "lần"],
  use_roa: ["Tỷ suất sinh lời trên tài sản (ROA)", "So sánh lợi nhuận với tài sản để xem hiệu quả sử dụng tài sản trong 12 tháng gần nhất.", "%"],
  use_roe: ["Tỷ suất sinh lời trên vốn chủ sở hữu (ROE)", "So sánh lợi nhuận với vốn chủ sở hữu trong 12 tháng gần nhất. Mức vay nợ có thể ảnh hưởng tỷ lệ này.", "%"],
  use_eps: ["Thu nhập mỗi cổ phiếu (EPS)", "Phần lợi nhuận tính trên một cổ phiếu phổ thông trong 12 tháng gần nhất.", "đồng/cổ phiếu"],
  growth_eps: growth("Thu nhập mỗi cổ phiếu", "kỳ hiện tại"),
  growth_rev_latest: growth("Doanh thu", "quý gần nhất"),
  growth_rev_prev: growth("Doanh thu", "quý liền trước"),
  growth_rev_ttm: growth("Doanh thu", "12 tháng gần nhất"),
  growth_np_latest: growth("Lợi nhuận sau thuế", "quý gần nhất"),
  growth_np_prev: growth("Lợi nhuận sau thuế", "quý liền trước"),
  growth_np_ttm: growth("Lợi nhuận sau thuế", "12 tháng gần nhất"),
  foreign_net_val: flow("khối ngoại", "mua"),
  foreign_net_vol: flow("khối ngoại", "mua", true),
  prop_net_val: flow("khối tự doanh", "mua"),
  prop_net_vol: flow("khối tự doanh", "mua", true),
  foreign_net_sell_val: flow("khối ngoại", "bán"),
  foreign_net_sell_vol: flow("khối ngoại", "bán", true),
  prop_net_sell_val: flow("khối tự doanh", "bán"),
  prop_net_sell_vol: flow("khối tự doanh", "bán", true),
  take_profit_pct: ["Chốt lời", "Ngưỡng tăng tính từ giá mua mô phỏng. Giá khớp thực tế trong kiểm thử có thể khác ngưỡng."],
  stop_loss_pct: ["Cắt lỗ", "Ngưỡng giảm tính từ giá mua mô phỏng. Mức lỗ mô phỏng có thể vượt ngưỡng này."],
  trailing_stop_pct: ["Dừng lỗ động (Trailing Stop)", "Đo mức giảm từ đỉnh giá ghi nhận trong thời gian nắm giữ. Mốc tham chiếu thay đổi khi xuất hiện đỉnh mới."],
};
