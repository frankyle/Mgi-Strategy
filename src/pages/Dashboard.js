// src/pages/Dashboard.js
import React, { useEffect, useState } from "react";
import { DollarSign, Target, CheckCircle2, Percent } from "lucide-react";
import { supabase } from "../supabaseClient";
import DashboardHeader from "../components/dashboard/DashboardHeader";
import { MetricCard } from "../components/dashboard/MetricCard";
import WatchlistPanel from "../components/dashboard/WatchlistPanel";
import GradingSnapshot from "../components/dashboard/GradingSnapshot";
import GradeSetupCard from "../components/dashboard/GradeSetupCard";
import PerformanceCard from "../components/dashboard/PerformanceCard";
import RecentTradeIdeas from "../components/dashboard/RecentTradeIdeas";
import { getSetups } from "./SetupMatchGrader/SetupMatchGraderService";
import { getTrades as getPersonalTrades } from "./PersonalAccount/PersonalAccountService";
import { getTrades as getFundedTrades } from "./FundedAccount/FundedTradeService";
import { getWatchlistPairs } from "./SetupMatchGrader/pairWatchlist";
import {
  combineTrades,
  calcNetProfit,
  calcWinRate,
  tradesForMonth,
  setupsInLastDays,
  percentChange,
} from "../utils/dashboardStats";

const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [setups, setSetups] = useState([]);
  const [trades, setTrades] = useState([]);
  const [firstName, setFirstName] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);

      const {
        data: { user },
      } = await supabase.auth.getUser();
      const name = user?.user_metadata?.full_name || user?.email || "";
      setFirstName(name.split(" ")[0].split("@")[0]);

      const [setupsRes, personalRes, fundedRes] = await Promise.all([
        getSetups(),
        getPersonalTrades(),
        getFundedTrades(),
      ]);

      setSetups(setupsRes.success ? setupsRes.data : []);
      setTrades(
        combineTrades(
          personalRes.success ? personalRes.data : [],
          fundedRes.success ? fundedRes.data : []
        )
      );
      setLoading(false);
    };
    load();
  }, []);

  const pairs = getWatchlistPairs();
  const publishedIdeas = setups.filter((s) => s.is_published);

  // ---- Metric 1: Net P&L this month ----
  const thisMonthTrades = tradesForMonth(trades, 0);
  const lastMonthTrades = tradesForMonth(trades, -1);
  const netProfit = calcNetProfit(thisMonthTrades);
  const lastNetProfit = calcNetProfit(lastMonthTrades);
  const netProfitTrend = percentChange(netProfit, lastNetProfit);

  // ---- Metric 2: Win rate, all-time ----
  const winRate = calcWinRate(trades);

  // ---- Metric 3: Setups logged this week vs the week before ----
  const thisWeekSetups = setupsInLastDays(setups, 7);
  const lastWeekSetups = setupsInLastDays(setups, 14).filter(
    (s) => !thisWeekSetups.some((t) => t.id === s.id)
  );
  const setupsTrend = percentChange(thisWeekSetups.length, lastWeekSetups.length);

  // ---- Metric 4: Full match rate, all-time ----
  const fullMatchCount = setups.filter((s) => s.grade === "full").length;
  const fullMatchRate = setups.length ? Math.round((fullMatchCount / setups.length) * 100) : 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      <DashboardHeader name={firstName} />

      {/* Metric cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Net P&L (this month)"
          value={loading ? "…" : `${netProfit < 0 ? "−" : ""}$${Math.abs(netProfit).toFixed(2)}`}
          icon={DollarSign}
          trend={netProfitTrend !== null ? { value: netProfitTrend, isPositive: netProfitTrend >= 0 } : null}
          trendLabel="vs last month"
          delay={0.05}
          color={netProfit >= 0 ? "green" : "red"}
        />

        <MetricCard
          title="Win rate (all time)"
          value={loading ? "…" : `${winRate}%`}
          icon={Percent}
          trendLabel={`${trades.length} trade${trades.length === 1 ? "" : "s"} logged`}
          delay={0.1}
          color="blue"
        />

        <MetricCard
          title="Setups logged this week"
          value={loading ? "…" : thisWeekSetups.length}
          icon={Target}
          trend={setupsTrend !== null ? { value: setupsTrend, isPositive: setupsTrend >= 0 } : null}
          trendLabel="vs last week"
          delay={0.15}
          color="indigo"
        />

        <MetricCard
          title="Full match rate"
          value={loading ? "…" : `${fullMatchRate}%`}
          icon={CheckCircle2}
          trendLabel={`${fullMatchCount} of ${setups.length} setups`}
          delay={0.2}
          color="purple"
        />
      </div>

      {/* Chart + main action */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <PerformanceCard trades={trades} loading={loading} />
        </div>
        <div className="lg:col-span-4">
          <GradeSetupCard count={thisWeekSetups.length} loading={loading} />
        </div>
      </div>

      {/* Pairs + grading */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <WatchlistPanel pairs={pairs} setups={setups} />
        </div>
        <div className="lg:col-span-5">
          <GradingSnapshot setups={setups} />
        </div>
      </div>

      <RecentTradeIdeas ideas={publishedIdeas} />
    </div>
  );
};

export default Dashboard;
