"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CashTimelinePoint } from "@/types/domain";

interface CashflowChartProps {
  timeline: CashTimelinePoint[];
  limitTry: number;
  exceedsLimit: boolean;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    payload: {
      name: string;
      fullLabel: string;
      bakiyeM: number;
      limitM: number;
      deltaTry: number;
    };
  }>;
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  const isBreach = item.bakiyeM < item.limitM;

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white/95 p-3 shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-obsidian-800/95">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {item.fullLabel}
      </p>
      <div className="mt-1.5 flex items-baseline gap-2">
        <span
          className={`font-mono text-base font-bold tabular-nums ${
            isBreach
              ? "text-red-600 dark:text-red-400"
              : item.bakiyeM >= 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-slate-900 dark:text-white"
          }`}
        >
          {item.bakiyeM > 0 ? `+${item.bakiyeM.toFixed(2)}` : item.bakiyeM.toFixed(2)}M ₺
        </span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">kümülatif</span>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-4 border-t border-slate-100 pt-1.5 text-[11px] dark:border-white/10">
        <span className="text-slate-500 dark:text-slate-400">Limit tamponu:</span>
        <span
          className={`font-mono font-semibold tabular-nums ${
            isBreach ? "text-red-500" : "text-emerald-500"
          }`}
        >
          {(item.bakiyeM - item.limitM).toFixed(2)}M ₺
        </span>
      </div>
    </div>
  );
}

export function CashflowChart({
  timeline,
  limitTry,
  exceedsLimit,
}: CashflowChartProps) {
  const limitM = Number((-limitTry / 1_000_000).toFixed(2));
  const data = timeline.map((pt) => ({
    name: `G${pt.day}`,
    fullLabel: pt.label,
    bakiyeM: Number((pt.cumulativeBalanceTry / 1_000_000).toFixed(2)),
    limitM,
    deltaTry: pt.cashDeltaTry,
  }));

  const minVal = Math.min(...data.map((d) => d.bakiyeM), limitM - 1.5);
  const maxVal = Math.max(...data.map((d) => d.bakiyeM), 2);
  const strokeColor = exceedsLimit ? "#ef4444" : "#10b981";
  const gradientId = exceedsLimit ? "cashFillRed" : "cashFillEmerald";

  return (
    <div className="h-[270px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 14, right: 16, left: -6, bottom: 4 }}>
          <defs>
            <linearGradient id="cashFillEmerald" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.01} />
            </linearGradient>
            <linearGradient id="cashFillRed" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.32} />
              <stop offset="95%" stopColor="#ef4444" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 4"
            vertical={false}
            stroke="rgba(148, 163, 184, 0.14)"
          />
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: "#94a3b8", fontFamily: "var(--font-jetbrains)" }}
            dy={6}
          />
          <YAxis
            domain={[Math.floor(minVal), Math.ceil(maxVal)]}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${v}M`}
            tick={{ fontSize: 11, fill: "#94a3b8", fontFamily: "var(--font-jetbrains)" }}
            width={48}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine y={0} stroke="rgba(148, 163, 184, 0.35)" strokeDasharray="2 3" />
          <ReferenceLine
            y={limitM}
            stroke="#ef4444"
            strokeWidth={1.75}
            strokeDasharray="6 4"
            label={{
              value: `LİMİT ${limitM.toFixed(1)}M ₺`,
              position: "insideTopRight",
              fill: "#f87171",
              fontSize: 10,
              fontWeight: 700,
              fontFamily: "var(--font-jetbrains)",
            }}
          />
          <Area
            type="monotone"
            dataKey="bakiyeM"
            stroke={strokeColor}
            strokeWidth={2.75}
            fill={`url(#${gradientId})`}
            dot={{
              r: 4,
              strokeWidth: 2,
              fill: "#0b0e13",
              stroke: strokeColor,
            }}
            activeDot={{
              r: 6,
              strokeWidth: 2,
              fill: strokeColor,
              stroke: "#ffffff",
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
