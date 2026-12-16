"use client";

import { activeConditions, createEmptyStrategyConditions, conditionIssue, type Side } from "@/lib/conditionValidation";

import {
  formatBacktestMetric,
  formatRewardRiskRatio,
  formatSignedPercent,
} from "@/lib/backtestPresentation";

import React, { useState, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef } from "react";
import {
  BookmarkCheck,
  CheckCircle,
  Coins,
  Play,
  Plus,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
  Layers,
  BarChart3,
  ListFilter,
  ArrowLeft,
  Bot,
  Sliders,
  FolderOpen,
  History,
  ChevronDown,
  ChevronUp,
  Settings2,
  Pencil,
  Info,
} from "lucide-react";
import {
  AdvancedBacktestRequest,
  BacktestConditionFilter,
  BacktestRequest,
  BacktestResponse,
  BacktestScopeType,
  MarketSyncStatusResponse,
  PortfolioBacktestResponse,
  RecentSignalItem,
  SavedStrategyItem,
  SectorItem,
  StockSymbolInfo,
  StrategyPresetItem,
  TradeLogItem,
  UserBacktestHistory,
} from "@/lib/types";
import {
  createUserPreset,
  updateUserPreset,
  deleteUserBacktest,
  deleteUserPreset,
  getMarketSyncStatus,
  getRecentStrategySignals,
  getStockSectors,
  getStockSymbols,
  getStrategyPresets,
  getUserBacktests,
  getUserPresets,
  runAdvancedBacktest,
  saveUserBacktest,
  triggerMarketSync,
} from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { EquityCurveChart } from "@/components/charts/EquityCurveChart";
import { DrawdownChart } from "@/components/charts/DrawdownChart";
import { StrategyPresetsList } from "@/components/backtest/StrategyPresetsList";
import { RecentSignalsSidebar } from "@/components/backtest/RecentSignalsSidebar";
import { DateRangePicker } from "@/components/backtest/DateRangePicker";
import { ScopeSelector } from "@/components/backtest/ScopeSelector";
import { BuyConditionModal } from "@/components/backtest/BuyConditionModal";
import { BuyConditionAdjuster } from "@/components/backtest/BuyConditionAdjuster";
import { SellConditionModal } from "@/components/backtest/SellConditionModal";
import { SellConditionAdjuster } from "@/components/backtest/SellConditionAdjuster";
import { PortfolioBreakdownTable } from "@/components/backtest/PortfolioBreakdownTable";
import { SaveStrategyModal } from "@/components/backtest/SaveStrategyModal";
import { SavedStrategiesManager } from "@/components/backtest/SavedStrategiesManager";
import { BacktestHistoryTable } from "@/components/backtest/BacktestHistoryTable";
import { BacktestResultSkeleton } from "@/components/backtest/BacktestResultSkeleton";
import {
  deleteStrategy,
  getCurrentDateTimeString,
  getDynamicDateRange,
  loadSavedStrategies,
  mapPresetToStrategyConfig,
  persistSavedStrategies,
  saveOrUpdateStrategy,
  toggleStrategyStatus,
  validateDateRange,
} from "@/lib/strategyStorage";

interface BacktestSimulatorTabProps {
  selectedSymbol: string;
  onSelectSymbol: (symbol: string) => void;
  backtestResult: BacktestResponse | null;
  onRunBacktest: (params: BacktestRequest) => void;
  loading: boolean;
}

export const BacktestSimulatorTab: React.FC<BacktestSimulatorTabProps> = ({
  selectedSymbol,
  onSelectSymbol,
  backtestResult,
  loading: externalLoading,
}) => {
  // Navigation Subtabs: "my_strategy" (Chiến lược của tôi) vs "presets" (Chiến lược mẫu) vs "history" (Sổ nhật ký)
  const [activeSubtab, setActiveSubtab] = useState<"my_strategy" | "presets" | "history">("my_strategy");

  // Authentication & Cá nhân hóa CSDL
  const { user, isAuthenticated } = useAuth();
  const [backtestHistories, setBacktestHistories] = useState<UserBacktestHistory[]>([]);
  const [loadingHistories, setLoadingHistories] = useState<boolean>(false);

  // Strategy View Mode within "Chiến lược của tôi": "manager" (Quản lý chiến thuật DNSE) vs "builder" (Phòng Lab Kiểm thử)
  // Mặc định luôn hiển thị giao diện Quản lý chiến thuật (manager) như Hình 2
  const [strategyViewMode, setStrategyViewMode] = useState<"manager" | "builder">("manager");
  const [savedStrategies, setSavedStrategies] = useState<SavedStrategyItem[]>(() => {
    return isAuthenticated ? [] : loadSavedStrategies();
  });
  const [isSaveModalOpen, setIsSaveModalOpen] = useState<boolean>(false);
  const [activeStrategyId, setActiveStrategyId] = useState<string | null>(null);

  // Strategy Basic Settings
  const [strategyName, setStrategyName] = useState<string>("Chiến lược mới");
  const [initialCapital, setInitialCapital] = useState<number>(100_000_000);
  const [modelType, setModelType] = useState<"lightgbm" | "lstm">("lightgbm");
  const [slippageRate, setSlippageRate] = useState<number>(0.0005); // 0.05%
  const [useAdvancedSettings, setUseAdvancedSettings] = useState<boolean>(false);

  const [isAdvancedSettingsOpen, setIsAdvancedSettingsOpen] = useState<boolean>(false);

  // Dynamic Date Range (mặc định 1 năm gần nhất tính tới phiên giao dịch mới nhất)
  const defaultDates = useMemo(() => getDynamicDateRange(), []);
  const [startDate, setStartDate] = useState<string>(defaultDates.start);
  const [endDate, setEndDate] = useState<string>(defaultDates.end);
  const [marketSession, setMarketSession] = useState<MarketSyncStatusResponse | null>(null);
  const [isSyncingMarket, setIsSyncingMarket] = useState<boolean>(false);

  // Scope Selection (Rổ chỉ số / Cổ phiếu / Danh mục / Ngành)
  const [scopeType, setScopeType] = useState<BacktestScopeType>("index");
  const [selectedIndex, setSelectedIndex] = useState<string>("VN30");
  const [selectedSector, setSelectedSector] = useState<string>("Ngân hàng");
  const [portfolioSymbols, setPortfolioSymbols] = useState<string[]>([
    "VIC",
    "HPG",
    "FPT",
    "VNM",
    "MWG",
  ]);

  const [buyConditions, setBuyConditions] = useState(() => createEmptyStrategyConditions().buy);
  const [sellConditions, setSellConditions] = useState(() => createEmptyStrategyConditions().sell);
  const [hint, setHint] = useState<string | null>(null);
  const guide = { current: hint, select: setHint, ai: useAdvancedSettings };
  const issue = conditionIssue(buyConditions, sellConditions);
  const capitalIssue =
    useAdvancedSettings && (!Number.isFinite(initialCapital) || initialCapital < 10_000_000)
      ? "Vốn đầu tư ban đầu phải từ 10.000.000 VNĐ trở lên."
      : "";
  const formIssue = issue || capitalIssue;

  function applyConditions(side: Side, next: BacktestConditionFilter) {
    const previous = activeConditions(side === "buy" ? buyConditions : sellConditions, side);
    const added = activeConditions(next, side).find(key => !previous.includes(key));
    setHint(added ? side + "-" + added : null);
    if (side === "buy") setBuyConditions(next);
    else setSellConditions(next);
  }

  // Modals state
  const [isBuyModalOpen, setIsBuyModalOpen] = useState<boolean>(false);
  const [isSellModalOpen, setIsSellModalOpen] = useState<boolean>(false);

  // Metadata từ API
  const [availableSymbols, setAvailableSymbols] = useState<StockSymbolInfo[]>([]);
  const [availableSectors, setAvailableSectors] = useState<SectorItem[]>([]);
  const [presets, setPresets] = useState<StrategyPresetItem[]>([]);
  const [recentSignals, setRecentSignals] = useState<RecentSignalItem[]>([]);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [executionError, setExecutionError] = useState<string | null>(null);

  // Advanced Portfolio Backtest Results state
  const [portfolioResult, setPortfolioResult] = useState<PortfolioBacktestResponse | null>(null);
  const [hasExecuted, setHasExecuted] = useState<boolean>(false);
  const [isAdvancedLoading, setIsAdvancedLoading] = useState<boolean>(false);
  const [detailSymbol, setDetailSymbol] = useState<string | null>(null);
  const [resultsTab, setResultsTab] = useState<"portfolio" | "signals" | "breakdown" | "trades">("portfolio");

  const [runId, setRunId] = useState(0);
  const currentPayload: AdvancedBacktestRequest = {
    scope_type: scopeType, symbol: selectedSymbol, index_name: selectedIndex,
    sector_name: selectedSector, portfolio_symbols: portfolioSymbols,
    start_date: startDate, end_date: endDate, initial_capital: initialCapital,
    model_type: modelType, slippage_rate: slippageRate,
    use_advanced_settings: useAdvancedSettings,
    buy_conditions: buyConditions, sell_conditions: sellConditions,
  };
  const requestKey = JSON.stringify([currentPayload, strategyName, activeStrategyId, user?.id, isAuthenticated]);
  const requestSequence = useRef(0);
  const [resultKey, setResultKey] = useState(requestKey);
  if (resultKey !== requestKey) {
    setResultKey(requestKey);
    setPortfolioResult(null);
    setHasExecuted(false);
    setIsAdvancedLoading(false);
    setExecutionError(null);
  }
  // Invalidate outstanding responses on a committed configuration change or unmount.
  useLayoutEffect(() => () => { requestSequence.current += 1; }, [requestKey]);

  // Nạp dữ liệu ban đầu và nạp Saved Strategies từ LocalStorage
  useEffect(() => {
    async function loadInitialData() {
      try {
        const syncRes = await getMarketSyncStatus();
        if (syncRes && syncRes.target_date) {
          setMarketSession(syncRes);
          setEndDate(syncRes.target_date);
          const endD = new Date(syncRes.target_date);
          const startD = new Date(endD);
          startD.setFullYear(startD.getFullYear() - 1);
          setStartDate(startD.toISOString().split("T")[0]);
        }
      } catch (err) {
        console.debug("Không thể tải trạng thái phiên thị trường:", err);
      }

      try {
        const syms = await getStockSymbols();
        setAvailableSymbols(syms || []);
      } catch (err) {
        console.debug("Không thể tải danh sách cổ phiếu:", err);
      }

      try {
        const secs = await getStockSectors();
        setAvailableSectors(secs || []);
      } catch (err) {
        console.debug("Không thể tải danh sách ngành:", err);
      }

      try {
        const pRes = await getStrategyPresets();
        setPresets(pRes.presets || []);
      } catch (err) {
        console.debug("Không thể tải presets:", err);
      }

      try {
        const sRes = await getRecentStrategySignals();
        setRecentSignals(sRes.signals || []);
      } catch (err) {
        console.debug("Không thể tải tín hiệu mới:", err);
      }
    }

    loadInitialData();
  }, []);

  // Tự động đồng bộ Presets và Nhật ký Backtest từ CSDL
  useEffect(() => {
    let ignore = false;

    async function loadUserData() {
      if (!isAuthenticated) return;
      setSavedStrategies([]);
      setBacktestHistories([]);
      setLoadingHistories(true);
      try {
        const [presetsRes, historiesRes] = await Promise.allSettled([
          getUserPresets(),
          getUserBacktests(),
        ]);
        if (ignore) return;
        if (presetsRes.status === "rejected") setSavedToast("Chưa tải được chiến lược từ tài khoản. Hãy thử lại.");
        if (presetsRes.status === "fulfilled") {
          if (presetsRes.value && presetsRes.value.length > 0) {
            const dbPresets: SavedStrategyItem[] = presetsRes.value.map((p) => {
              const params = (p.parameters || {}) as Record<string, unknown>;
              return {
                id: p.id,
                name: p.name,
                status: (params.status === "draft" ? "draft" : "active") as "active" | "draft",
                created_at: p.created_at,
                updated_at: p.updated_at || p.created_at,
                scope_type: (params.scope_type as BacktestScopeType) || "stock",
                symbol: typeof params.symbol === "string" ? params.symbol : undefined,
                index_name: typeof params.index_name === "string" ? params.index_name : undefined,
                sector_name: typeof params.sector_name === "string" ? params.sector_name : undefined,
                portfolio_symbols: Array.isArray(params.portfolio_symbols)
                  ? (params.portfolio_symbols as string[])
                  : undefined,
                start_date: typeof params.start_date === "string" ? params.start_date : "2023-01-01",
                end_date: typeof params.end_date === "string" ? params.end_date : "2024-01-01",
                initial_capital:
                  typeof params.initial_capital === "number" ? params.initial_capital : 100_000_000,
                model_type: (params.model_type as "lightgbm" | "lstm" | "none") || "lightgbm",
                slippage_rate:
                  typeof params.slippage_rate === "number" ? params.slippage_rate : undefined,
                use_advanced_settings: Boolean(params.use_advanced_settings),
                buy_conditions: (params.buy_conditions as BacktestConditionFilter) ?? createEmptyStrategyConditions().buy,
                sell_conditions: (params.sell_conditions as BacktestConditionFilter) ?? createEmptyStrategyConditions().sell,
                last_metrics: params.metrics as SavedStrategyItem["last_metrics"],
              };
            });

            setSavedStrategies(dbPresets);
          } else {
            setSavedStrategies([]);
          }
        }
        if (historiesRes.status === "fulfilled") {
          setBacktestHistories(historiesRes.value);
        }
      } catch (err) {
        console.warn("Không thể tải dữ liệu cá nhân hóa:", err);
      } finally {
        if (!ignore) {
          setLoadingHistories(false);
        }
      }
    }

    loadUserData();
    return () => {
      ignore = true;
    };
  }, [isAuthenticated, user?.id]);

  // Xử lý Chạy kiểm thử nâng cao toàn diện (Chuẩn DNSE)
  const handleRunAdvancedSimulation = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (formIssue) return;

    // Kiểm tra ràng buộc dải ngày <= 365 ngày
    const dateValidation = validateDateRange(startDate, endDate);
    if (!dateValidation.isValid) {
      setSavedToast(dateValidation.error || "Lỗi dải ngày không hợp lệ!");
      setTimeout(() => setSavedToast(null), 4000);
      return;
    }

    setIsAdvancedLoading(true);
    setExecutionError(null);
    setDetailSymbol(null);

    const payload = structuredClone(currentPayload);
    const sequence = ++requestSequence.current;
    const current = () => requestSequence.current === sequence;

    try {
      const res = await runAdvancedBacktest(payload);
      if (!current()) return;
      setPortfolioResult(res);
      setHasExecuted(true);
      setResultsTab("portfolio");

      // Tự động lưu kết quả vào Sổ nhật ký khi chạy kiểm thử thành công
      if (res.aggregate_metrics) {
        try {
          const targetSymbol =
            payload.scope_type === "stock"
              ? payload.symbol
              : payload.scope_type === "index"
                ? payload.index_name
                : payload.scope_type === "sector"
                  ? payload.sector_name
                  : "PORTFOLIO";

          const historyPayload = {
            symbol: targetSymbol || "VNINDEX",
            strategy_name: strategyName || `Chiến lược ${targetSymbol}`,
            strategy_type: res.config?.model_type === "none" || (!res.config?.model_type && !payload.use_advanced_settings)
              ? "Chiến lược theo quy tắc"
              : res.config?.model_type === "lstm" || payload.model_type === "lstm"
                ? "Mô hình PyTorch LSTM" : "Mô hình LightGBM",
            start_date: res.start_date,
            end_date: res.end_date,
            initial_capital: res.aggregate_metrics.initial_capital,
            config: res.config || {},
            total_return: res.aggregate_metrics.total_return_pct,
            sharpe_ratio: res.aggregate_metrics.sharpe_ratio,
            max_drawdown: res.aggregate_metrics.max_drawdown_pct,
            win_rate: res.aggregate_metrics.win_rate_pct,
            equity_curve: res.portfolio_equity_curve || [],
          };

          if (isAuthenticated) {
            saveUserBacktest(historyPayload).then((savedItem) => {
              if (current()) setBacktestHistories((prev) => [savedItem, ...prev]);
            }).catch((err) => console.warn("Lỗi auto-save history:", err));
          } else {
            const localItem: UserBacktestHistory = {
              id: "local_" + Date.now(),
              ...historyPayload,
              executed_at: new Date().toISOString(),
            };
            setBacktestHistories((prev) => [localItem, ...prev]);
          }
        } catch (e) {
          console.warn("Không thể tự động lưu nhật ký:", e);
        }
      }

      // Cập nhật kết quả vào chiến lược đã lưu nếu đang sửa hoặc cùng tên
      if (res.aggregate_metrics) {
        const newMetrics = {
          roi_pct: res.aggregate_metrics.total_return_pct,
          bh_roi_pct: res.aggregate_metrics.buy_and_hold_return_pct,
          excess_pct: res.aggregate_metrics.excess_return_pct,
          sharpe: res.aggregate_metrics.sharpe_ratio,
          mdd_pct: res.aggregate_metrics.max_drawdown_pct,
          win_rate_pct: res.aggregate_metrics.win_rate_pct,
          trades: res.aggregate_metrics.total_trades,
          max_gain_pct: res.aggregate_metrics.max_gain_pct,
          max_loss_pct: res.aggregate_metrics.max_loss_pct,
          reward_risk_ratio: res.aggregate_metrics.reward_risk_ratio,
        };

        setSavedStrategies((prev) => {
          const updated = prev.map((s) => {
            if (
              s.id === activeStrategyId ||
              s.name.trim().toLowerCase() === strategyName.trim().toLowerCase()
            ) {
              return {
                ...s,
                last_metrics: newMetrics,
                updated_at: getCurrentDateTimeString(),
              };
            }
            return s;
          });
          persistSavedStrategies(updated);
          return updated;
        });
      }
    } catch (err: unknown) {
      if (!current()) return;
      const msg = err instanceof Error ? err.message : String(err);
      setExecutionError(msg);
      setSavedToast(`Lỗi chạy kiểm thử: ${msg}`);
      setTimeout(() => setSavedToast(null), 5000);
    } finally {
      if (current()) setIsAdvancedLoading(false);
    }
  };

  // A load-and-run action must use the newly committed form, including its validation.
  const runLoadedStrategy = useEffectEvent(() => { void handleRunAdvancedSimulation(); });
  useEffect(() => {
    if (!runId) return;
    const sequence = requestSequence.current;
    const timer = window.setTimeout(() => {
      if (sequence === requestSequence.current) runLoadedStrategy();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [runId]);

  // Đặt lại nhanh dải ngày về 1 năm tới phiên mới nhất
  const handleResetToLatestSession = () => {
    const target = marketSession?.target_date || defaultDates.end;
    const endD = new Date(target);
    const startD = new Date(endD);
    startD.setFullYear(startD.getFullYear() - 1);
    setEndDate(target);
    setStartDate(startD.toISOString().split("T")[0]);
    setSavedToast(`Đã đặt lại dải ngày 1 năm tới phiên ${target}`);
    setTimeout(() => setSavedToast(null), 3000);
  };

  // Đồng bộ / làm mới nến thị trường phiên mới nhất
  const handleSyncMarket = async () => {
    setIsSyncingMarket(true);
    try {
      await triggerMarketSync();
      const syncRes = await getMarketSyncStatus();
      if (syncRes && syncRes.target_date) {
        setMarketSession(syncRes);
        setEndDate(syncRes.target_date);
        const endD = new Date(syncRes.target_date);
        const startD = new Date(endD);
        startD.setFullYear(startD.getFullYear() - 1);
        setStartDate(startD.toISOString().split("T")[0]);
        setSavedToast(`Đã đồng bộ dữ liệu phiên ${syncRes.target_date} thành công!`);
      } else {
        setSavedToast("Đã kiểm tra dữ liệu thị trường (phiên mới nhất đã sẵn sàng)!");
      }
    } catch {
      setSavedToast("Hệ thống đã cập nhật dữ liệu phiên mới nhất.");
    } finally {
      setIsSyncingMarket(false);
      setTimeout(() => setSavedToast(null), 3500);
    }
  };

  // Áp dụng Preset chuẩn DNSE (1-Click nạp cấu hình và điều kiện thực chiến)
  const handleApplyPreset = (preset: StrategyPresetItem) => {
    setActiveSubtab("my_strategy");
    setStrategyViewMode("builder");
    setHint(null);
    setStrategyName(preset.name);
    setModelType(preset.model_type);

    // Xóa kết quả cũ khi nạp preset mới, đợi người dùng tự nhấn chạy kiểm thử
    setPortfolioResult(null);
    setHasExecuted(false);

    const config = mapPresetToStrategyConfig(preset);
    setScopeType(config.scope_type);
    if (config.symbol) onSelectSymbol(config.symbol);
    if (config.index_name) setSelectedIndex(config.index_name);
    if (config.sector_name) setSelectedSector(config.sector_name);
    if (config.portfolio_symbols) setPortfolioSymbols(config.portfolio_symbols);
    setBuyConditions(config.buy_conditions);
    setSellConditions(config.sell_conditions);

    setSavedToast(
      `Đã nạp chiến lược "${preset.name}" với đầy đủ điều kiện kích hoạt. Nhấn "CHẠY KIỂM THỬ" để bắt đầu!`
    );
    setTimeout(() => setSavedToast(null), 4000);
  };

  // Lưu chiến lược vào danh sách và localStorage (Có xử lý trùng lặp và cập nhật)
  const handleSaveStrategyData = async ({
    name,
    status,
    overwriteExistingId,
  }: {
    name: string;
    status: "active" | "draft";
    overwriteExistingId?: string;
  }) => {
    const currentMetrics = metrics
      ? {
        roi_pct: metrics.total_return_pct,
        bh_roi_pct: metrics.buy_and_hold_return_pct,
        excess_pct: metrics.excess_return_pct,
        sharpe: metrics.sharpe_ratio,
        mdd_pct: metrics.max_drawdown_pct,
        win_rate_pct: metrics.win_rate_pct,
        trades: metrics.total_trades,
        max_gain_pct: metrics.max_gain_pct,
        max_loss_pct: metrics.max_loss_pct,
        reward_risk_ratio: metrics.reward_risk_ratio,
      }
      : undefined;

    const { updatedList, activeId, action } = saveOrUpdateStrategy(
      savedStrategies,
      {
        name,
        status,
        overwriteExistingId,
        scope_type: scopeType,
        symbol: selectedSymbol,
        index_name: selectedIndex,
        sector_name: selectedSector,
        portfolio_symbols: portfolioSymbols,
        start_date: startDate,
        end_date: endDate,
        initial_capital: initialCapital,
        model_type: modelType,
        slippage_rate: slippageRate,
        use_advanced_settings: useAdvancedSettings,
        buy_conditions: buyConditions,
        sell_conditions: sellConditions,
        metrics: currentMetrics,
      }
    );

    let resolvedId = activeId;

    if (isAuthenticated) {
      try {
        const saved = await (overwriteExistingId ? updateUserPreset.bind(null, overwriteExistingId) : createUserPreset)(name, `Chiến lược ${name}`, {
          scope_type: scopeType,
          symbol: selectedSymbol,
          index_name: selectedIndex,
          sector_name: selectedSector,
          portfolio_symbols: portfolioSymbols,
          start_date: startDate,
          end_date: endDate,
          initial_capital: initialCapital,
          model_type: modelType,
          slippage_rate: slippageRate,
          use_advanced_settings: useAdvancedSettings,
          buy_conditions: buyConditions,
          sell_conditions: sellConditions,
          metrics: currentMetrics,
          status,
        });
        resolvedId = saved.id;
      } catch {
        persistSavedStrategies(savedStrategies);
        setSavedToast("Chưa lưu được lên tài khoản. Hãy thử lại; bản cũ được giữ nguyên.");
        return false;
      }
    }
    const committed = updatedList.map(item => item.id === activeId ? { ...item, id: resolvedId } : item);
    persistSavedStrategies(committed);
    setSavedStrategies(committed);
    setActiveStrategyId(resolvedId);
    setStrategyName(name);

    setSavedToast(
      action === "created"
        ? `Đã lưu chiến lược mới "${name}" thành công!`
        : `Đã cập nhật chiến lược "${name}" thành công!`
    );
    setTimeout(() => setSavedToast(null), 4000);
    return true;
  };

  // Nạp cấu hình từ một chiến lược đã lưu vào phòng Lab
  const handleLoadStrategy = (strat: SavedStrategyItem, runImmediately = false) => {
    setHint(null);
    const buy = strat.buy_conditions ?? createEmptyStrategyConditions().buy;
    // Legacy saved payloads without a connector are interpreted as AND by the API.
    const sell: BacktestConditionFilter = strat.sell_conditions
      ? { ...strat.sell_conditions, condition_logic: strat.sell_conditions.condition_logic ?? "AND" }
      : createEmptyStrategyConditions().sell;
    const loadedCapitalOk =
      !(strat.use_advanced_settings ?? false) ||
      (Number.isFinite(strat.initial_capital) && strat.initial_capital >= 10_000_000);
    const canRun = runImmediately && !conditionIssue(buy, sell) && loadedCapitalOk;
    setActiveStrategyId(strat.id);
    setStrategyName(strat.name);
    setScopeType(strat.scope_type);
    if (strat.symbol) onSelectSymbol(strat.symbol);
    if (strat.index_name) setSelectedIndex(strat.index_name);
    if (strat.sector_name) setSelectedSector(strat.sector_name);
    if (strat.portfolio_symbols) setPortfolioSymbols(strat.portfolio_symbols);
    setStartDate(strat.start_date);
    setEndDate(strat.end_date);
    setInitialCapital(strat.initial_capital);
    if (strat.model_type && strat.model_type !== "none") {
      setModelType(strat.model_type);
    }
    if (strat.slippage_rate !== undefined) setSlippageRate(strat.slippage_rate);
    setUseAdvancedSettings(strat.use_advanced_settings ?? false);
    setBuyConditions(buy);
    setSellConditions(sell);

    // Xóa kết quả trước đó nếu không chạy ngay
    if (!canRun) {
      setPortfolioResult(null);
      setHasExecuted(false);
    }

    // Chuyển sang giao diện Phòng Lab kiểm thử
    setStrategyViewMode("builder");

    if (canRun) {
      setRunId(id => id + 1);
    }
  };

  // Đổi trạng thái Triển khai <-> Chưa triển khai (Bật/Tắt theo dõi)
  const handleToggleStatus = async (strategyId: string) => {
    const targetStrat = savedStrategies.find((s) => s.id === strategyId);
    if (!targetStrat) return;

    const { updatedList, nextStatus } = toggleStrategyStatus(savedStrategies, strategyId);
    if (isAuthenticated) {
      try {
        await updateUserPreset(strategyId, targetStrat.name, null, { ...targetStrat, metrics: targetStrat.last_metrics, status: nextStatus });
      } catch {
        persistSavedStrategies(savedStrategies);
        setSavedToast("Chưa cập nhật được trạng thái trên tài khoản. Hãy thử lại.");
        return;
      }
    }
    setSavedStrategies(updatedList);

    setSavedToast(
      `Chiến lược "${targetStrat.name}" đã chuyển sang: ${nextStatus === "active" ? "Triển khai (Đang theo dõi)" : "Chưa triển khai (Bản nháp)"
      }`
    );
    setTimeout(() => setSavedToast(null), 3500);
  };

  // Xóa chiến lược khỏi danh sách
  const handleDeleteStrategy = async (strategyId: string): Promise<boolean> => {
    const strat = savedStrategies.find(item => item.id === strategyId);
    if (!strat) return false;
    if (isAuthenticated) {
      try { await deleteUserPreset(strategyId); }
      catch { setSavedToast("Chưa xóa được trên tài khoản. Bản lưu vẫn được giữ."); return false; }
    }
    const { updatedList, deleted } = deleteStrategy(savedStrategies, strategyId);
    if (deleted) {
      setSavedStrategies(updatedList);
      if (activeStrategyId === strategyId) setActiveStrategyId(null);
      setSavedToast(`Đã xóa chiến lược "${strat.name}"`);
      setTimeout(() => setSavedToast(null), 3000);
    }
    return deleted;
  };

  // Lấy các metrics hiển thị
  const metrics = portfolioResult?.aggregate_metrics || backtestResult?.metrics;
  const equityCurve = portfolioResult?.portfolio_equity_curve || backtestResult?.equity_curve || [];

  const trades: TradeLogItem[] = useMemo(() => {
    if (detailSymbol && portfolioResult?.individual_results?.[detailSymbol]) {
      return portfolioResult.individual_results[detailSymbol].trades || [];
    }
    if (portfolioResult?.individual_results) {
      const all: TradeLogItem[] = [];
      for (const res of Object.values(portfolioResult.individual_results)) {
        if (res.trades) all.push(...res.trades);
      }
      return all.sort((a, b) => (b.exec_date || "").localeCompare(a.exec_date || ""));
    }
    return backtestResult?.trades || [];
  }, [detailSymbol, portfolioResult, backtestResult]);

  const isAlphaPositive = (metrics?.excess_return_pct ?? 0) >= 0;
  const isLoading = isAdvancedLoading || externalLoading;

  // Trích xuất Deal đỉnh (Max Gain) và Max Loss kèm mã cổ phiếu cụ thể chuẩn DNSE
  const bestDealInfo = useMemo(() => {
    let best = { pct: -Infinity, symbol: "" };
    let worst = { pct: Infinity, symbol: "" };

    if (portfolioResult?.individual_results) {
      for (const [sym, res] of Object.entries(portfolioResult.individual_results)) {
        for (const t of res.trades || []) {
          const ret = t.realized_return_pct;
          if (typeof ret === "number" && Number.isFinite(ret)) {
            if (ret > 0 && ret > best.pct) {
              best = { pct: ret, symbol: sym };
            }
            if (ret < 0 && ret < worst.pct) {
              worst = { pct: ret, symbol: sym };
            }
          }
        }
      }
    } else if (backtestResult?.trades) {
      for (const t of backtestResult.trades) {
        const ret = t.realized_return_pct;
        if (typeof ret === "number" && Number.isFinite(ret)) {
          if (ret > 0 && ret > best.pct) {
            best = { pct: ret, symbol: backtestResult.symbol };
          }
          if (ret < 0 && ret < worst.pct) {
            worst = { pct: ret, symbol: backtestResult.symbol };
          }
        }
      }
    }

    return {
      best:
        best.pct > -Infinity
          ? best
          : metrics?.max_gain_pct != null && metrics.max_gain_pct > 0
            ? { pct: metrics.max_gain_pct, symbol: selectedSymbol }
            : null,
      worst:
        worst.pct < Infinity
          ? worst
          : metrics?.max_loss_pct != null && metrics.max_loss_pct < 0
            ? { pct: metrics.max_loss_pct, symbol: selectedSymbol }
            : null,
    };
  }, [portfolioResult, backtestResult, metrics, selectedSymbol]);





  return (
    <div className="space-y-4">
      {/* 1. Header Thanh Điều hướng Subtabs */}
      <div className="relative flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/90 p-3 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Nút 1: Quản lý chiến lược */}
          <button
            type="button"
            onClick={() => {
              setActiveSubtab("my_strategy");
              setStrategyViewMode("manager");
            }}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${activeSubtab === "my_strategy" && strategyViewMode === "manager"
                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent"
              }`}
          >
            <FolderOpen className="h-4 w-4 shrink-0" />
            <span>Quản lý chiến lược</span>
            <span className="rounded bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-mono text-slate-300 border border-slate-700/60">
              {savedStrategies.length}
            </span>
          </button>

          {/* Nút 2: Phòng giả lập chiến lược */}
          <button
            type="button"
            onClick={() => {
              setActiveSubtab("my_strategy");
              setStrategyViewMode("builder");
              // Nếu chưa từng chạy kiểm thử, đảm bảo ở trạng thái chờ
              if (!hasExecuted) {
                setPortfolioResult(null);
              }
            }}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${activeSubtab === "my_strategy" && strategyViewMode === "builder"
                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent"
              }`}
          >
            <Sliders className="h-4 w-4 shrink-0" />
            <span>Phòng giả lập chiến lược</span>
          </button>

          {/* Nút 3: Mẫu chiến lược khởi tạo */}
          <button
            type="button"
            onClick={() => setActiveSubtab("presets")}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${activeSubtab === "presets"
                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent"
              }`}
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>Mẫu chiến lược khởi tạo</span>
          </button>

          {/* Nút 4: Sổ nhật ký kiểm thử */}
          <button
            type="button"
            onClick={() => setActiveSubtab("history")}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${activeSubtab === "history"
                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent"
              }`}
          >
            <History className="h-4 w-4 shrink-0" />
            <span>Sổ nhật ký</span>
            <span className="rounded bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-mono text-slate-300 border border-slate-700/60">
              {backtestHistories.length}
            </span>
          </button>
        </div>

        {/* Floating Toast Notification (Tránh layout shift) */}
        {savedToast && (
          <div className="absolute top-full right-3 mt-2 z-30 flex items-center gap-2 rounded-lg bg-slate-900 border border-emerald-500/40 px-3.5 py-2 text-xs font-medium text-slate-100 shadow-xl backdrop-blur-md animate-fade-in">
            {savedToast.startsWith("Chưa") ? <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" /> : <CheckCircle className="h-4 w-4 shrink-0 text-emerald-400" />}
            <span role="status" aria-live="polite">{savedToast}</span>
            {strategyViewMode === "builder" && (
              <button
                type="button"
                onClick={() => setStrategyViewMode("manager")}
                className="ml-1 text-[11px] underline text-emerald-400 hover:text-emerald-300 font-bold cursor-pointer"
              >
                [Xem danh sách]
              </button>
            )}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 2. NỘI DUNG SUBTAB: KHO CHIẾN THUẬT MẪU (DNSE PRESET LIBRARY) */}
      {/* ========================================================================= */}
      {activeSubtab === "presets" && (
        <StrategyPresetsList
          presets={presets}
          onApplyPreset={handleApplyPreset}
          loading={isLoading}
        />
      )}

      {/* ========================================================================= */}
      {/* NỘI DUNG SUBTAB: SỔ NHẬT KÝ KIỂM THỬ (BACKTEST HISTORY) */}
      {/* ========================================================================= */}
      {activeSubtab === "history" && (
        <BacktestHistoryTable
          histories={backtestHistories}
          isLoading={loadingHistories}
          onRefresh={async () => {
            if (isAuthenticated) {
              setLoadingHistories(true);
              try {
                const list = await getUserBacktests();
                setBacktestHistories(list);
              } catch (err) {
                console.warn("Lỗi làm mới nhật ký:", err);
              } finally {
                setLoadingHistories(false);
              }
            }
          }}
          onDeleteHistories={async (ids) => {
            // Xóa ở backend nếu đã đăng nhập và id không phải dạng local_
            if (isAuthenticated) {
              const apiDeletes = ids
                .filter((id) => !id.startsWith("local_"))
                .map((id) => deleteUserBacktest(id).catch((err: unknown) => console.warn("Lỗi xóa record:", id, err)));
              await Promise.allSettled(apiDeletes);
            }
            // Cập nhật state local
            const idSet = new Set(ids);
            setBacktestHistories((prev) => prev.filter((item) => !idSet.has(item.id)));
            setSavedToast(`Đã xóa ${ids.length} bản ghi khỏi Sổ nhật ký!`);
            setTimeout(() => setSavedToast(null), 3000);
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* 3. NỘI DUNG SUBTAB: CHIẾN THUẬT CỦA TÔI (QUẢN LÝ HOẶC PHÒNG LAB) */}
      {/* ========================================================================= */}
      {activeSubtab === "my_strategy" && strategyViewMode === "manager" && (
        <SavedStrategiesManager
          strategies={savedStrategies}
          onCreateStrategy={() => {
            const empty = createEmptyStrategyConditions();
            setBuyConditions(empty.buy);
            setSellConditions(empty.sell);
            setHint(null);
            setExecutionError(null);
            setStrategyName("Chiến lược mới");
            setActiveStrategyId(null);
            setPortfolioResult(null);
            setHasExecuted(false);
            setStrategyViewMode("builder");
          }}
          onRunStrategy={(strat) => handleLoadStrategy(strat, true)}
          onEditStrategy={(strat) => handleLoadStrategy(strat, false)}
          onToggleStatus={handleToggleStatus}
          onDeleteStrategy={handleDeleteStrategy}
        />
      )}

      {activeSubtab === "my_strategy" && strategyViewMode === "builder" && (
        <div className="space-y-4">
          {/* Thanh tác vụ: Quay lại Quản lý chiến lược */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStrategyViewMode("manager")}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-400 hover:text-emerald-400 hover:bg-slate-800/60 transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Quay lại Quản lý chiến lược ({savedStrategies.length} chiến lược)</span>
            </button>
          </div>

          {/* BỐ CỤC 2 CỘT CHUẨN DNSE ENTRADE X: Form bên trái (5 cols) | Dashboard kết quả bên phải (7 cols) */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
            {/* CỘT TRÁI: FORM CẤU HÌNH CHIẾN LƯỢC (TINH GỌN, KHÔNG CẦN CUỘN) */}
            <div className="space-y-3.5 xl:col-span-5 xl:sticky xl:top-4 min-w-0">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 backdrop-blur-sm space-y-3.5 overflow-hidden">
                {/* Header Form: Tên chiến lược & Date Range Picker */}
                <div className="flex flex-col gap-2.5 pb-3 border-b border-slate-800/80">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                      <Sliders className="h-4 w-4 shrink-0" />
                    </div>
                    <div className="group relative flex-1 min-w-0 flex items-center">
                      <input
                        type="text"
                        value={strategyName}
                        onChange={(e) => setStrategyName(e.target.value)}
                        className="w-full bg-transparent text-sm font-bold text-slate-100 pr-7 py-0.5 border-b border-transparent hover:border-slate-700 focus:border-emerald-500 focus:outline-none sm:text-base truncate transition-colors"
                        title="Nhấn để đổi tên chiến lược"
                        placeholder="Nhập tên chiến lược..."
                      />
                      <Pencil className="pointer-events-none absolute right-1 h-3.5 w-3.5 text-slate-500 group-hover:text-slate-300 transition-colors" />
                    </div>
                  </div>

                  {/* DateRangePicker có ràng buộc <= 1 năm chuẩn DNSE kèm tự động đồng bộ phiên mới nhất */}
                  <div className="w-full min-w-0">
                    <DateRangePicker
                      startDate={startDate}
                      endDate={endDate}
                      onChangeStartDate={setStartDate}
                      onChangeEndDate={setEndDate}
                      latestSessionDate={marketSession?.target_date || defaultDates.end}
                      sessionLabel={marketSession?.status_label}
                      onResetLatest={handleResetToLatestSession}
                      onSyncMarket={handleSyncMarket}
                      isSyncing={isSyncingMarket}
                    />
                  </div>
                </div>

                {/* Scope Selector: Rổ chỉ số, Cổ phiếu, Danh mục, Ngành */}
                <ScopeSelector
                  scopeType={scopeType}
                  onChangeScopeType={setScopeType}
                  selectedSymbol={selectedSymbol}
                  onChangeSymbol={onSelectSymbol}
                  selectedIndex={selectedIndex}
                  onChangeIndex={setSelectedIndex}
                  selectedSector={selectedSector}
                  onChangeSector={setSelectedSector}
                  portfolioSymbols={portfolioSymbols}
                  onChangePortfolioSymbols={setPortfolioSymbols}
                  symbols={availableSymbols}
                  sectors={availableSectors}
                />

                {/* Accordion Điều kiện Mua & Điều kiện Bán (Chuẩn giao diện DNSE) */}
                <div className="space-y-3">
                  {/* Card Điều kiện Mua [M] - Tinh chỉnh thông số chuẩn DNSE */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-3">
                    <div className="flex items-center justify-between pb-1.5 border-b border-slate-800/80">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-[11px] font-bold text-emerald-400">
                          M
                        </span>
                        <span className="text-xs font-bold text-slate-200">Điều kiện Mua</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsBuyModalOpen(true)}
                        className="flex items-center gap-1 rounded-lg bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/20 transition-all cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Thêm điều kiện</span>
                      </button>
                    </div>

                    <BuyConditionAdjuster
                      guide={guide}
                      conditions={buyConditions}
                      onChange={setBuyConditions}
                      onOpenAddModal={() => setIsBuyModalOpen(true)}
                      onDuplicateCondition={(key) => {
                        setSavedToast(`Đã nhân bản điều kiện ${key.toUpperCase()}`);
                        setTimeout(() => setSavedToast(null), 2500);
                      }}
                    />
                  </div>

                  {/* Card Điều kiện Bán [B] */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500/20 text-[11px] font-bold text-rose-400">
                          B
                        </span>
                        <span className="text-xs font-bold text-slate-200">Điều kiện Bán</span>
                        {(() => {
                          const c = activeConditions(sellConditions, "sell").length;
                          return c > 0 ? (
                            <span className="rounded-full bg-rose-500/20 px-1.5 py-0.2 text-[10px] font-bold text-rose-400">
                              {c}
                            </span>
                          ) : null;
                        })()}
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsSellModalOpen(true)}
                        className="flex items-center gap-1 rounded-lg bg-rose-500/10 px-2 py-1 text-xs font-semibold text-rose-400 border border-rose-500/30 hover:bg-rose-500/20 transition-all cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Thêm điều kiện</span>
                      </button>
                    </div>

                    <SellConditionAdjuster
                      guide={guide}
                      conditions={sellConditions}
                      onChange={setSellConditions}
                      onOpenAddModal={() => setIsSellModalOpen(true)}
                      onDuplicateCondition={(key) => {
                        setSavedToast(`Đã nhân bản điều kiện ${key.toUpperCase()}`);
                        setTimeout(() => setSavedToast(null), 2500);
                      }}
                    />
                  </div>
                </div>

                {/* Collapsible Cài đặt nâng cao (Vốn, AI Model, Slippage) */}
                <div
                  className={`rounded-lg border transition-colors ${useAdvancedSettings
                    ? "border-emerald-500/40 bg-slate-950/80"
                    : "border-slate-800 bg-slate-950/50"
                    } overflow-hidden`}
                >
                  <div className="flex items-center justify-between p-2.5 text-xs">
                    <div className="flex items-start gap-2.5">
                      <Settings2
                        className={`h-4 w-4 shrink-0 mt-0.5 ${useAdvancedSettings ? "text-emerald-400" : "text-slate-400"
                          }`}
                      />
                      <div>
                        <div className="font-semibold text-slate-200 flex items-center gap-1.5 flex-wrap">
                          <span>Cài đặt nâng cao (Vốn, Mô hình AI, Trượt giá)</span>
                          {useAdvancedSettings && (
                            <span className="text-[9px] bg-emerald-500/15 text-emerald-400 font-semibold px-1.5 py-0.5 rounded border border-emerald-500/30">
                              Đang áp dụng
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {useAdvancedSettings ? (
                            <span className="text-emerald-400 font-medium">
                              Vốn {(initialCapital / 1e6).toFixed(0)} triệu • {modelType === "lightgbm" ? "LightGBM" : "LSTM"} • Trượt giá {(slippageRate * 100).toFixed(2)}%
                            </span>
                          ) : (
                            <span>Đang tắt: Khớp 100% theo quy tắc kỹ thuật (Không tính trượt giá)</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {/* Switch bật / tắt áp dụng nâng cao */}
                      <label className="relative inline-flex items-center cursor-pointer" title={useAdvancedSettings ? "Tắt cài đặt nâng cao" : "Bật cài đặt nâng cao"}>
                        <input
                          type="checkbox"
                          checked={useAdvancedSettings}
                          onChange={(e) => {
                            const val = e.target.checked;
                            setUseAdvancedSettings(val);
                            if (val) setIsAdvancedSettingsOpen(true);
                          }}
                          className="sr-only peer"
                        />
                        <div className="w-8 h-4 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-4 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-emerald-500 peer-checked:after:bg-white"></div>
                      </label>
                      <button
                        type="button"
                        onClick={() => setIsAdvancedSettingsOpen(!isAdvancedSettingsOpen)}
                        className="flex h-6 w-6 items-center justify-center hover:bg-slate-800/80 rounded-md text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                        title={isAdvancedSettingsOpen ? "Thu gọn" : "Mở rộng"}
                      >
                        {isAdvancedSettingsOpen ? (
                          <ChevronUp className="h-4 w-4 shrink-0" />
                        ) : (
                          <ChevronDown className="h-4 w-4 shrink-0" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isAdvancedSettingsOpen && (
                    <div className="p-3 pt-1 border-t border-slate-800/60 space-y-2.5">
                      {!useAdvancedSettings ? (
                        <div className="rounded-lg border border-slate-800/90 bg-slate-900/60 p-2.5 text-[11px] text-slate-400 leading-relaxed">
                          <p className="font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                            <Info className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            <span>Cài đặt mặc định đang kích hoạt:</span>
                          </p>
                          <ul className="list-disc pl-4 space-y-1 text-[10px] text-slate-400">
                            <li>
                              Khớp lệnh <strong className="text-slate-200">100% theo bộ điều kiện Mua & Bán</strong> bạn cài đặt phía trên.
                            </li>
                            <li>
                              <strong className="text-slate-200">Không tính trượt giá (0.00%)</strong>: Lệnh khớp đúng giá thị trường lý tưởng.
                            </li>
                            <li>
                              <strong className="text-slate-200">Không có mô hình AI can thiệp</strong>: Bảo đảm chiến lược vận hành thuần túy theo quy tắc kỹ thuật định sẵn.
                            </li>
                          </ul>
                          <div className="mt-2 text-[10px] text-emerald-400 font-medium">
                            Gạt công tắc bên phải phía trên nếu bạn muốn kích hoạt Vốn tùy chỉnh, Mô hình AI hoặc đo kiểm Trượt giá.
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {/* Vốn ban đầu */}
                          <div>
                            <label htmlFor="advanced-initial-capital" className="block text-[11px] font-medium text-slate-400 mb-1">
                              Vốn đầu tư ban đầu (VNĐ)
                            </label>
                            <input
                              id="advanced-initial-capital"
                              type="number"
                              step="10000000"
                              min="10000000"
                              value={Number.isFinite(initialCapital) && initialCapital > 0 ? initialCapital : ""}
                              onChange={(e) =>
                                setInitialCapital(e.target.value === "" ? 0 : Number(e.target.value))
                              }
                              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-100 focus:border-emerald-500 focus:outline-none"
                            />
                          </div>

                          {/* Mô hình AI */}
                          <div>
                            <label htmlFor="advanced-ai-model" className="block text-[11px] font-medium text-slate-400 mb-1">
                              Mô hình dự báo tín hiệu AI
                            </label>
                            <select
                              id="advanced-ai-model"
                              value={modelType}
                              onChange={(e) => setModelType(e.target.value as "lightgbm" | "lstm")}
                              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-100 focus:border-emerald-500 focus:outline-none"
                            >
                              <option value="lightgbm">LightGBM (Mô hình cây quyết định GBDT)</option>
                              <option value="lstm">PyTorch LSTM (Mô hình chuỗi đa biến)</option>
                            </select>
                          </div>

                          {/* Trượt giá */}
                          <div>
                            <label className="block text-[11px] font-medium text-slate-400 mb-1">
                              Tỷ lệ trượt giá khớp lệnh (Slippage)
                            </label>
                            <select
                              value={slippageRate}
                              onChange={(e) => setSlippageRate(Number(e.target.value))}
                              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-100 focus:border-emerald-500 focus:outline-none"
                            >
                              <option value={0.0005}>0.05% (Thanh khoản cao, nhóm VN30)</option>
                              <option value={0.0010}>0.10% (Thanh khoản trung bình)</option>
                              <option value={0.0020}>0.20% (Thị trường biến động lớn)</option>
                            </select>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {formIssue && <p role="status" className="text-xs text-slate-400">{formIssue}</p>}
                <button
                  type="button"
                  onClick={handleRunAdvancedSimulation}
                  disabled={isLoading || !!formIssue || !validateDateRange(startDate, endDate).isValid}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 py-2.5 text-xs font-bold text-slate-950 enabled:hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-400 disabled:cursor-not-allowed disabled:shadow-none transition-all shadow-md shadow-emerald-500/10 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-950 border-t-transparent shrink-0" />
                      <span>Đang kiểm thử danh mục...</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-current shrink-0" />
                      <span>
                        CHẠY KIỂM THỬ{" "}
                        {scopeType === "index"
                          ? `(${selectedIndex})`
                          : scopeType === "sector"
                            ? `(${selectedSector || "Ngành"})`
                            : scopeType === "portfolio"
                              ? `(${portfolioSymbols.length} mã)`
                              : `(${selectedSymbol})`}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* CỘT PHẢI: DASHBOARD KẾT QUẢ ĐỊNH LƯỢNG (KHÔNG CẦN CUỘN TRANG) */}
            <div className="space-y-4 xl:col-span-7 min-w-0">

              {/* ===================================================================== */}
              {/* KHU VỰC HIỂN THỊ KẾT QUẢ ĐỊNH LƯỢNG */}
              {/* ===================================================================== */}

              {/* 1. Trạng thái đang chạy kiểm thử: Hiển thị Skeleton Loading chuẩn DNSE */}
              {isLoading && <BacktestResultSkeleton />}

              {!isLoading && executionError && (
                <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200 flex items-start gap-2.5">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                  <div>
                    <div className="font-bold text-rose-300">Không thể hoàn tất kiểm thử</div>
                    <p className="mt-1 text-rose-200/90">{executionError}</p>
                  </div>
                </div>
              )}

              {/* 2. Trạng thái chưa chạy kiểm thử: Hiển thị Mascot và lời nhắc chuẩn DNSE ảnh 1 */}
              {!isLoading && (!hasExecuted || !portfolioResult) && (
                <div className="flex flex-col items-center justify-center rounded-lg border border-slate-800 bg-slate-900 p-8 text-center min-h-[340px]">
                  <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-slate-800 text-blue-400 border border-slate-700 mb-3">
                    <Bot className="h-7 w-7" />
                  </div>
                  <h4 className="text-base font-bold text-slate-200">
                    Lựa chọn điều kiện để chạy chiến lược.
                  </h4>
                  <p className="mt-1 max-w-md text-xs text-slate-400">
                    Chọn Rổ chỉ số (VN30/VN100), Nhóm ngành hoặc Cổ phiếu mục tiêu, thiết lập điều kiện
                    Mua/Bán và nhấn <strong>&ldquo;CHẠY KIỂM THỬ&rdquo;</strong> để bắt đầu mô phỏng thực tế.
                  </p>
                </div>
              )}

              {/* 3. Khi đã có kết quả thực tế sau khi nhấn kiểm thử: Hiển thị Banner tổng hợp & Lưới chỉ số + Biểu đồ */}
              {!isLoading && hasExecuted && portfolioResult && (
                <div className="space-y-4 animate-fade-in">
                  {/* Banner tóm tắt phạm vi đã kiểm thử kèm nút Lưu chiến lược */}
                  {portfolioResult && (
                    <div className="flex flex-col gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 sm:flex-row sm:items-center sm:justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-slate-950 font-bold shrink-0">
                          ✓
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-emerald-400 text-sm">
                              {portfolioResult.scope_target}
                            </span>
                            <span className="text-slate-300">
                              ({portfolioResult.symbols_count} cổ phiếu thành phần)
                            </span>
                          </div>
                          <div className="text-slate-400 font-mono text-[11px] mt-0.5">
                            Dải ngày: <strong>{portfolioResult.start_date}</strong> → <strong>{portfolioResult.end_date}</strong>
                            {useAdvancedSettings && (
                              <span>
                                {" "}• Vốn:{" "}
                                <strong>{portfolioResult.aggregate_metrics.initial_capital.toLocaleString("vi-VN")} đ</strong>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Nút Lưu chiến lược theo ngữ cảnh khi đã có kết quả kiểm thử */}
                      <button
                        type="button"
                        onClick={() => setIsSaveModalOpen(true)}
                        className="flex items-center gap-1.5 self-start sm:self-auto rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500 hover:text-slate-950 transition-all cursor-pointer shrink-0 shadow-sm"
                        title="Lưu cấu hình chiến lược và kết quả này vào tab Quản lý chiến lược"
                      >
                        <BookmarkCheck className="h-4 w-4 shrink-0" />
                        <span>Lưu chiến lược</span>
                      </button>
                    </div>
                  )}

                  {/* THẺ TỔNG QUAN HIỆU QUẢ GIAO DỊCH & BIỂU ĐỒ DONUT WIN/LOSS CHUẨN DNSE ENTRADE X */}
                  <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 backdrop-blur-sm">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                      {/* BÊN TRÁI: BIỂU ĐỒ DONUT TỶ LỆ THẮNG / THUA LỚN */}
                      <div className="md:col-span-4 flex flex-col items-center justify-center p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                        {(() => {
                          const hasClosedTrades = (metrics?.total_trades ?? 0) > 0 && metrics?.win_rate_pct != null;
                          const circumference = 2 * Math.PI * 38;
                          return (
                            <>
                              <div className="relative flex h-24 w-24 items-center justify-center">
                                <svg className="h-24 w-24 -rotate-90 transform" viewBox="0 0 100 100">
                                  {/* Vòng tròn nền (Trung tính khi chưa có lệnh đóng, đỏ nhẹ khi đã có lệnh) */}
                                  <circle
                                    cx="50"
                                    cy="50"
                                    r="38"
                                    stroke="currentColor"
                                    strokeWidth="8"
                                    className={hasClosedTrades ? "text-rose-500/30" : "text-slate-700/50"}
                                    fill="transparent"
                                  />
                                  {/* Cung tròn Thắng (Xanh lá) */}
                                  <circle
                                    cx="50"
                                    cy="50"
                                    r="38"
                                    stroke="currentColor"
                                    strokeWidth="8"
                                    strokeDasharray={circumference}
                                    strokeDashoffset={
                                      hasClosedTrades
                                        ? circumference * (1 - (metrics?.win_rate_pct ?? 0) / 100)
                                        : circumference
                                    }
                                    strokeLinecap="round"
                                    className="text-emerald-400 transition-all duration-700 ease-out"
                                    fill="transparent"
                                  />
                                </svg>
                                <div className="absolute flex flex-col items-center justify-center text-center">
                                  <span className="text-lg font-black text-slate-100">
                                    {formatBacktestMetric(metrics?.win_rate_pct, 0, "%")}
                                  </span>
                                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                                    Tỷ lệ thắng
                                  </span>
                                </div>
                              </div>
                              <div className="mt-1.5 text-[10px] font-medium text-slate-400">
                                Tổng: {metrics?.total_trades ?? 0} lệnh đóng
                              </div>
                            </>
                          );
                        })()}
                        {/* Chú thích Donut: Lệnh Lãi vs Lệnh Lỗ */}
                        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-semibold">
                          <div className="flex items-center gap-1.5 whitespace-nowrap text-emerald-400">
                            <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                            <span>{metrics?.winning_trades ?? 0} Lệnh lãi</span>
                          </div>
                          <div className="flex items-center gap-1.5 whitespace-nowrap text-rose-400">
                            <span className="h-2 w-2 rounded-full bg-rose-500 shrink-0" />
                            <span>{metrics?.losing_trades ?? 0} Lệnh lỗ</span>
                          </div>
                        </div>
                      </div>

                      {/* BÊN PHẢI: 4 THẺ THÔNG SỐ GIAO DỊCH CHUẨN MỰC TẬP TRUNG */}
                      <div className="md:col-span-8 grid grid-cols-2 gap-2.5">
                        {/* 1. Lãi cao nhất (Lệnh đỉnh) */}
                        <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-2.5 hover:border-slate-700 transition-all">
                          <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
                            <span className="truncate">Lãi cao nhất</span>
                            {bestDealInfo.best?.symbol && (
                              <span className="shrink-0 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 border border-emerald-500/30">
                                {bestDealInfo.best.symbol}
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-base font-bold text-emerald-400 font-mono">
                            {formatSignedPercent(bestDealInfo.best?.pct ?? null)}
                          </div>
                          <p className="mt-0.5 text-[9px] text-slate-500 truncate">Lệnh đạt tỷ suất lợi nhuận cao nhất</p>
                        </div>

                        {/* 2. Lỗ sâu nhất (Max Loss) */}
                        <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-2.5 hover:border-slate-700 transition-all">
                          <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
                            <span className="truncate">Lỗ sâu nhất</span>
                            {bestDealInfo.worst?.symbol && (
                              <span className="shrink-0 rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300 border border-rose-500/30">
                                {bestDealInfo.worst.symbol}
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-base font-bold text-rose-400 font-mono">
                            {formatSignedPercent(bestDealInfo.worst?.pct ?? null)}
                          </div>
                          <p className="mt-0.5 text-[9px] text-slate-500 truncate">Mức lỗ tối đa của một giao dịch</p>
                        </div>

                        {/* 3. Lãi bình quân / lệnh */}
                        <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-2.5 hover:border-slate-700 transition-all">
                          <div className="text-[11px] font-medium text-slate-400">Lãi TB / giao dịch</div>
                          <div className={`mt-1 text-base font-bold font-mono ${(metrics?.avg_trade_return_pct ?? 0) >= 0 ? "text-slate-100" : "text-rose-400"}`}>
                            {formatSignedPercent(metrics?.avg_trade_return_pct)}
                          </div>
                          <p className="mt-0.5 text-[9px] text-slate-500 truncate">Kỳ vọng lợi nhuận bình quân mỗi vị thế</p>
                        </div>

                        {/* 4. Tỷ lệ Lợi nhuận / Rủi ro */}
                        <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-2.5 hover:border-slate-700 transition-all">
                          <div className="text-[11px] font-medium text-slate-400 truncate">Lợi nhuận / Rủi ro (R:R)</div>
                          <div className="mt-1 text-base font-bold font-mono text-slate-100">
                            {formatRewardRiskRatio(metrics?.reward_risk_ratio)}
                          </div>
                          <p className="mt-0.5 text-[9px] text-slate-500 truncate">
                            {formatRewardRiskRatio(metrics?.reward_risk_ratio) === "—" && (metrics?.total_trades ?? 0) > 0
                              ? (metrics?.losing_trades ?? 0) === 0
                                ? "Không có lệnh lỗ để tính tỷ lệ"
                                : (metrics?.winning_trades ?? 0) === 0
                                  ? "Không có lệnh lãi để tính tỷ lệ"
                                  : "Lãi trung bình / độ lớn lỗ trung bình"
                              : "Lãi trung bình / độ lớn lỗ trung bình"}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-400">—: chỉ số không xác định hoặc chưa đủ dữ liệu.</p>
                  {/* Lưới 5 Chỉ số Định lượng cốt lõi */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                    {/* 1. ROI */}
                    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 hover:border-slate-700 transition-all">
                      <div className="flex items-center justify-between text-slate-400 text-[11px] font-medium">
                        <span>Lợi nhuận (ROI)</span>
                        {(metrics?.total_return_pct ?? 0) >= 0 ? (
                          <TrendingUp className="h-4 w-4 text-emerald-400 shrink-0" />
                        ) : (
                          <TrendingDown className="h-4 w-4 text-rose-400 shrink-0" />
                        )}
                      </div>
                      <div className="mt-1 text-base font-bold font-mono">
                        <span className={(metrics?.total_return_pct ?? 0) >= 0 ? "text-emerald-400" : "text-rose-400"}>
                          {formatSignedPercent(metrics?.total_return_pct)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        Mua &amp; Giữ: {metrics ? `${metrics.buy_and_hold_return_pct.toFixed(2)}%` : "—"}
                      </p>
                    </div>

                    {/* 2. Alpha */}
                    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 hover:border-slate-700 transition-all">
                      <div className="flex items-center justify-between text-slate-400 text-[11px] font-medium">
                        <span>Lãi vượt trội (Alpha)</span>
                        <Sparkles className="h-4 w-4 text-emerald-400 shrink-0" />
                      </div>
                      <div className="mt-1 text-base font-bold font-mono">
                        <span className={isAlphaPositive ? "text-emerald-400" : "text-rose-400"}>
                          {formatSignedPercent(metrics?.excess_return_pct)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] text-slate-500">Lãi thêm so với Mua &amp; Giữ</p>
                    </div>

                    {/* 3. Sharpe */}
                    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 hover:border-slate-700 transition-all">
                      <div className="flex items-center justify-between text-slate-400 text-[11px] font-medium">
                        <span>Chỉ số Sharpe</span>
                        <Coins className="h-4 w-4 text-slate-400 shrink-0" />
                      </div>
                      <div className="mt-1 text-base font-bold font-mono text-slate-100">
                        {formatBacktestMetric(metrics?.sharpe_ratio)}
                      </div>
                      <p className="mt-0.5 text-[10px] text-slate-500">Sinh lời / rủi ro (&gt;1 là tốt)</p>
                    </div>

                    {/* 4. MDD */}
                    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 hover:border-slate-700 transition-all">
                      <div className="flex items-center justify-between text-slate-400 text-[11px] font-medium">
                        <span>Sụt giảm tối đa (MDD)</span>
                        <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0" />
                      </div>
                      <div className="mt-1 text-base font-bold font-mono text-rose-400">
                        {metrics ? `-${Math.abs(metrics.max_drawdown_pct).toFixed(2)}%` : "—"}
                      </div>
                      <p className="mt-0.5 text-[10px] text-slate-500">Mức giảm lớn nhất từ đỉnh</p>
                    </div>

                    {/* 5. Chi phí */}
                    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 col-span-2 sm:col-span-1 hover:border-slate-700 transition-all">
                      <div className="flex items-center justify-between text-slate-400 text-[11px] font-medium">
                        <span>Tổng thuế &amp; phí</span>
                        <Wallet className="h-4 w-4 text-slate-400 shrink-0" />
                      </div>
                      <div className="mt-1 text-base font-bold font-mono text-slate-200">
                        {metrics ? `${(metrics.total_costs / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} k` : "—"}
                      </div>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        Phí 0.15% + Thuế 0.1%
                      </p>
                    </div>
                  </div>

                  {/* Subtabs Xem Kết quả (Biểu đồ Danh mục vs Tín hiệu AI vs Bảng Phân rã vs Nhật ký Lệnh) */}
                  <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setResultsTab("portfolio")}
                      className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition-all cursor-pointer ${resultsTab === "portfolio"
                          ? "bg-slate-800 text-emerald-400 border border-slate-700 shadow-sm"
                          : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
                        }`}
                    >
                      <BarChart3 className="h-4 w-4 shrink-0" />
                      <span>Biểu đồ tài sản</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setResultsTab("signals")}
                      className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition-all cursor-pointer ${resultsTab === "signals"
                          ? "bg-slate-800 text-emerald-400 border border-slate-700 shadow-sm"
                          : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
                        }`}
                    >
                      <Sparkles className="h-4 w-4 shrink-0" />
                      <span>Tín hiệu AI ({recentSignals.length})</span>
                    </button>

                    {portfolioResult && (
                      <button
                        type="button"
                        onClick={() => setResultsTab("breakdown")}
                        className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition-all cursor-pointer ${resultsTab === "breakdown"
                            ? "bg-slate-800 text-emerald-400 border border-slate-700 shadow-sm"
                            : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
                          }`}
                      >
                        <Layers className="h-4 w-4 shrink-0" />
                        <span>Phân rã từng mã ({portfolioResult.symbols_count})</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setResultsTab("trades")}
                      className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition-all cursor-pointer ${resultsTab === "trades"
                          ? "bg-slate-800 text-emerald-400 border border-slate-700 shadow-sm"
                          : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
                        }`}
                    >
                      <ListFilter className="h-4 w-4 shrink-0" />
                      <span>Sổ lệnh thực thi {detailSymbol ? `(${detailSymbol})` : `(${trades.length})`}</span>
                    </button>

                    {detailSymbol && (
                      <button
                        type="button"
                        onClick={() => setDetailSymbol(null)}
                        className="ml-auto flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-emerald-400 hover:bg-slate-700 border border-slate-700 cursor-pointer"
                      >
                        <ArrowLeft className="h-3 w-3 shrink-0" />
                        <span>Quay lại tổng quan danh mục</span>
                      </button>
                    )}
                  </div>

                  {/* Tab 1: Biểu đồ tài sản Portfolio */}
                  {resultsTab === "portfolio" && (
                    <div className="space-y-3">
                      {detailSymbol && portfolioResult?.individual_results?.[detailSymbol] && (
                        <div className="flex items-center justify-between rounded-lg bg-emerald-500/10 px-3.5 py-2 border border-emerald-500/20 text-xs">
                          <span className="font-semibold text-emerald-400">
                            Đang xem kết quả riêng mã: <strong className="font-bold text-white ml-1">{detailSymbol}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => setDetailSymbol(null)}
                            className="text-slate-400 hover:text-slate-200 underline cursor-pointer text-[11px]"
                          >
                            Xem lại tổng hợp danh mục
                          </button>
                        </div>
                      )}

                      <EquityCurveChart
                        equityCurve={
                          detailSymbol && portfolioResult?.individual_results?.[detailSymbol]
                            ? portfolioResult.individual_results[detailSymbol].equity_curve
                            : equityCurve
                        }
                        initialCapital={
                          detailSymbol
                            ? portfolioResult?.individual_results?.[detailSymbol]?.metrics?.initial_capital ||
                            initialCapital / (portfolioResult?.symbols_count || 1)
                            : initialCapital
                        }
                        height={320}
                        strategyLabel={useAdvancedSettings ? "Chiến lược kết hợp AI (Mô phỏng lịch sử)" : "Chiến lược (Quy tắc lọc)"}
                        strategyShortLabel={useAdvancedSettings ? "AI" : "Chiến lược"}
                      />
                      <DrawdownChart
                        equityCurve={
                          detailSymbol && portfolioResult?.individual_results?.[detailSymbol]
                            ? portfolioResult.individual_results[detailSymbol].equity_curve
                            : equityCurve
                        }
                        height={130}
                      />
                    </div>
                  )}

                  {/* Tab: Tín hiệu AI */}
                  {resultsTab === "signals" && (
                    <RecentSignalsSidebar
                      signals={recentSignals}
                      onSelectSymbol={(sym) => {
                        onSelectSymbol(sym);
                      }}
                    />
                  )}

                  {/* Tab 2: Bảng Phân rã chi tiết từng mã thành phần */}
                  {resultsTab === "breakdown" && portfolioResult && (
                    <PortfolioBreakdownTable
                      items={portfolioResult.symbols_breakdown}
                      selectedSymbol={detailSymbol}
                      onSelectSymbol={(sym) => {
                        setDetailSymbol(sym);
                        setResultsTab("portfolio");
                      }}
                    />
                  )}

                  {/* Tab 3: Bảng Nhật ký Khớp lệnh Thực tế */}
                  {resultsTab === "trades" && (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 backdrop-blur-sm">
                      <div className="mb-3 flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-bold text-slate-100 sm:text-base">
                            Sổ Lệnh Khớp Thực Tế (Quy chuẩn T+2)
                          </h3>
                          <p className="text-[11px] text-slate-400">
                            {detailSymbol
                              ? `Lịch sử các vòng giao dịch riêng của mã ${detailSymbol}`
                              : "Chi tiết từng vòng mua và bán, phân loại chuẩn lý do đóng vị thế"}
                          </p>
                        </div>
                        <span className="rounded bg-slate-800 px-2 py-1 text-xs font-semibold text-slate-300 border border-slate-700">
                          {trades.length} Giao dịch
                        </span>
                      </div>

                      <div className="max-h-96 overflow-y-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="sticky top-0 border-b border-slate-800 bg-slate-950 text-slate-400">
                            <tr>
                              <th className="px-3 py-2 font-semibold">Mã GD</th>
                              <th className="px-3 py-2 font-semibold">Lệnh</th>
                              <th className="px-3 py-2 font-semibold">Ngày khớp</th>
                              <th className="px-3 py-2 font-semibold">Giá khớp</th>
                              <th className="px-3 py-2 font-semibold">Khối lượng</th>
                              <th className="px-3 py-2 font-semibold">Phí + Thuế</th>
                              <th className="px-3 py-2 font-semibold">Lãi/Lỗ ròng</th>
                              <th className="px-3 py-2 font-semibold">Hiệu suất</th>
                              <th className="px-3 py-2 text-right font-semibold">Lý do đóng vị thế</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60">
                            {trades.map((tr) => {
                              const isBuy = tr.order_type === "BUY";
                              const isPnlPositive = (tr.realized_pnl ?? 0) >= 0;

                              const isStopLoss = tr.reason === "STOP_LOSS";
                              const isTakeProfit = tr.reason === "TAKE_PROFIT";
                              const isTrailing = tr.reason === "TRAILING_STOP";
                              const isClosePosition = tr.reason === "CLOSE_POSITION";
                              const isMaxHolding = tr.reason === "MAX_HOLDING_DAYS";
                              const isSignalExit = tr.reason === "SIGNAL_EXIT";

                              return (
                                <tr key={tr.trade_id} className="hover:bg-slate-800/30 transition-colors">
                                  <td className="px-3 py-2 font-mono text-slate-400">#{tr.trade_id}</td>
                                  <td className="px-3 py-2">
                                    <span
                                      className={`inline-flex items-center rounded px-2 py-0.5 text-[10px] font-bold ${isBuy
                                          ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20"
                                          : "bg-rose-500/15 text-rose-400 border border-rose-500/20"
                                        }`}
                                    >
                                      {isBuy ? "MUA" : "BÁN"}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2 font-mono text-slate-300">{tr.exec_date}</td>
                                  <td className="px-3 py-2 font-semibold text-slate-200 font-mono">
                                    {Math.round(tr.exec_price).toLocaleString("vi-VN")} đ
                                  </td>
                                  <td className="px-3 py-2 font-mono text-slate-300">
                                    {tr.shares.toLocaleString("vi-VN")} CP
                                  </td>
                                  <td className="px-3 py-2 text-slate-400 font-mono">
                                    {((tr.fee + tr.tax) / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} k
                                  </td>
                                  <td className="px-3 py-2 font-semibold font-mono">
                                    {tr.realized_pnl !== null ? (
                                      <span className={isPnlPositive ? "text-emerald-400" : "text-rose-400"}>
                                        {isPnlPositive ? "+" : ""}
                                        {tr.realized_pnl.toLocaleString("vi-VN")} đ
                                      </span>
                                    ) : (
                                      <span className="text-slate-500">—</span>
                                    )}
                                  </td>
                                  <td className="px-3 py-2 font-semibold font-mono">
                                    {tr.realized_return_pct !== null ? (
                                      <span className={isPnlPositive ? "text-emerald-400" : "text-rose-400"}>
                                        {formatSignedPercent(tr.realized_return_pct)}
                                      </span>
                                    ) : (
                                      <span className="text-slate-500">—</span>
                                    )}
                                  </td>
                                  <td className="px-3 py-2 text-right">
                                    {isStopLoss ? (
                                      <span className="inline-block rounded bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-300 border border-rose-500/30">
                                        Cắt lỗ (Stop Loss)
                                      </span>
                                    ) : isTakeProfit ? (
                                      <span className="inline-block rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 border border-emerald-500/30">
                                        Chốt lời (Take Profit)
                                      </span>
                                    ) : isTrailing ? (
                                      <span className="inline-block rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300 border border-amber-500/30">
                                        Chặn lỗ động (Trailing)
                                      </span>
                                    ) : isClosePosition ? (
                                      <span className="inline-block rounded bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300 border border-slate-700">
                                        Đóng vị thế cuối kỳ
                                      </span>
                                    ) : isMaxHolding ? (
                                      <span className="inline-block rounded bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300 border border-slate-700">
                                        Hết thời gian nắm giữ
                                      </span>
                                    ) : isSignalExit ? (
                                      <span className="inline-block rounded bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300 border border-slate-700">
                                        Tín hiệu đảo chiều
                                      </span>
                                    ) : (
                                      <span className="font-mono text-[11px] text-slate-400">
                                        {tr.reason || "—"}
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modals Cấu hình Điều kiện Mua / Bán chuẩn DNSE */}
      {isBuyModalOpen && <BuyConditionModal
        guide={guide}
        isOpen={isBuyModalOpen}
        onClose={() => setIsBuyModalOpen(false)}
        conditions={buyConditions}
        onApplyConditions={next => applyConditions("buy", next)}
      />}

      {isSellModalOpen && <SellConditionModal
        guide={guide}
        isOpen={isSellModalOpen}
        onClose={() => setIsSellModalOpen(false)}
        conditions={sellConditions}
        onApplyConditions={next => applyConditions("sell", next)}
      />}

      {/* Modal Lưu Chiến lược (Có cảnh báo trùng lặp & phân loại Triển khai / Chưa triển khai) */}
      <SaveStrategyModal
        isOpen={isSaveModalOpen}
        onClose={() => setIsSaveModalOpen(false)}
        currentStrategyName={strategyName}
        savedStrategies={savedStrategies}
        onSave={handleSaveStrategyData}
      />
    </div>
  );
};

