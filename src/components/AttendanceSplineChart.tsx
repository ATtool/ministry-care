import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { formatShortChartDate } from '../utils/attendanceAnalytics';

export interface SplineChartPoint {
  id: string;
  date: string;
  value: number;
  displayValue?: string;
  subtitle?: string;
}

interface AttendanceSplineChartProps {
  points: SplineChartPoint[];
  emptyMessage: string;
  height?: number;
  yMaxOverride?: number;
  yUnitSuffix?: string;
}

interface CoordPoint {
  x: number;
  y: number;
  data: SplineChartPoint;
}

/**
 * Converts sorted points into a smooth SVG cubic bezier path using
 * Catmull-Rom spline tangents, clamped to chart Y bounds so curves never
 * overshoot below 0 or above the ceiling.
 */
function buildSmoothSplinePath(
  pts: CoordPoint[],
  minY: number,
  maxY: number
): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;

  const clampY = (y: number) => Math.max(minY, Math.min(maxY, y));
  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;

  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = clampY(p1.y + (p2.y - p0.y) / 6);
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = clampY(p2.y - (p3.y - p1.y) / 6);

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(
      2
    )}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }

  return d;
}

export const AttendanceSplineChart: React.FC<AttendanceSplineChartProps> = ({
  points,
  emptyMessage,
  height = 208,
  yMaxOverride,
  yUnitSuffix = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(340);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const gradientId = useMemo(
    () => `arcticSplineGrad_${Math.random().toString(36).slice(2, 9)}`,
    []
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = el.clientWidth;
      if (next > 0) setWidth(next);
    };
    updateWidth();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateWidth);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  useEffect(() => {
    if (points.length > 0) {
      setActiveIdx(points.length - 1);
    } else {
      setActiveIdx(null);
    }
  }, [points.length]);

  const padLeft = 34;
  const padRight = 14;
  const padTop = 36;
  const padBottom = 26;
  const chartW = Math.max(120, width - padLeft - padRight);
  const chartH = Math.max(80, height - padTop - padBottom);
  const baselineY = padTop + chartH;

  const { yMax, yTicks } = useMemo(() => {
    if (yMaxOverride !== undefined) {
      const top = Math.max(1, yMaxOverride);
      return {
        yMax: top,
        yTicks: [0, Math.round(top / 2), top],
      };
    }
    const rawMax = Math.max(4, ...points.map((p) => p.value));
    const step =
      rawMax <= 10 ? 5 : rawMax <= 40 ? 10 : rawMax <= 120 ? 25 : Math.ceil(rawMax / 4 / 10) * 10;
    const niceMax = Math.ceil((rawMax * 1.12) / step) * step;
    return {
      yMax: niceMax,
      yTicks: [0, Math.round(niceMax / 2), niceMax],
    };
  }, [points, yMaxOverride]);

  const coords: CoordPoint[] = useMemo(() => {
    if (points.length === 0) return [];
    if (points.length === 1) {
      const v = Math.max(0, points[0].value);
      const y = baselineY - (v / yMax) * chartH;
      return [{ x: padLeft + chartW / 2, y, data: points[0] }];
    }
    return points.map((p, idx) => {
      const x = padLeft + (idx / (points.length - 1)) * chartW;
      const v = Math.max(0, p.value);
      const y = baselineY - (v / yMax) * chartH;
      return { x, y, data: p };
    });
  }, [points, baselineY, yMax, chartH, padLeft, chartW]);

  const linePath = useMemo(
    () => buildSmoothSplinePath(coords, padTop, baselineY),
    [coords, padTop, baselineY]
  );

  const areaPath = useMemo(() => {
    if (coords.length < 2) return '';
    const first = coords[0];
    const last = coords[coords.length - 1];
    return `${linePath} L ${last.x.toFixed(2)} ${baselineY.toFixed(2)} L ${first.x.toFixed(
      2
    )} ${baselineY.toFixed(2)} Z`;
  }, [coords, linePath, baselineY]);

  const xLabelIndices = useMemo(() => {
    if (coords.length === 0) return [];
    if (coords.length <= 5) return coords.map((_, i) => i);
    const maxLabels = width < 380 ? 4 : 5;
    const idxs = new Set<number>([0, coords.length - 1]);
    for (let k = 1; k < maxLabels - 1; k++) {
      idxs.add(Math.round((k * (coords.length - 1)) / (maxLabels - 1)));
    }
    return Array.from(idxs).sort((a, b) => a - b);
  }, [coords, width]);

  if (points.length === 0) {
    return (
      <div
        ref={containerRef}
        className="app-subcard flex flex-col items-center justify-center px-4 py-10 text-center"
      >
        <BarChart3 className="h-7 w-7 text-slate-400 dark:text-[#7DD3FC]/60" />
        <p className="mt-2 text-xs text-slate-500 dark:text-[#94AFC4]">
          {emptyMessage}
        </p>
      </div>
    );
  }

  const resolvedIdx =
    activeIdx !== null && activeIdx >= 0 && activeIdx < coords.length
      ? activeIdx
      : coords.length - 1;
  const activeCoord = coords[resolvedIdx];

  const handlePointerPick = (clientX: number) => {
    const el = containerRef.current;
    if (!el || coords.length === 0) return;
    const rect = el.getBoundingClientRect();
    const relX = clientX - rect.left;
    let bestIdx = 0;
    let bestDist = Infinity;
    coords.forEach((c, idx) => {
      const dist = Math.abs(c.x - relX);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    setActiveIdx(bestIdx);
  };

  // Clamp tooltip horizontally so it stays cleanly inside the chart box
  const tooltipLeft = Math.max(58, Math.min(width - 58, activeCoord.x));

  return (
    <div
      ref={containerRef}
      className="relative w-full select-none"
      onMouseMove={(e) => handlePointerPick(e.clientX)}
      onTouchStart={(e) => {
        if (e.touches[0]) handlePointerPick(e.touches[0].clientX);
      }}
      onTouchMove={(e) => {
        if (e.touches[0]) handlePointerPick(e.touches[0].clientX);
      }}
      onClick={(e) => handlePointerPick(e.clientX)}
    >
      {/* Floating Tooltip Pill (#162B3C) */}
      <div
        className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl border border-[rgba(148,179,204,0.25)] bg-[#162B3C] px-2.5 py-1 text-center shadow-[0_8px_20px_-4px_rgba(5,12,20,0.65)] transition-all duration-150"
        style={{ left: `${tooltipLeft}px` }}
      >
        <div className="flex items-center justify-center gap-1.5 whitespace-nowrap text-[11px] font-bold text-[#F8FAFC]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#7DD3FC]" />
          <span>
            {activeCoord.data.displayValue ?? `${activeCoord.data.value}${yUnitSuffix}`}
          </span>
          <span className="font-medium text-[#94AFC4]">
            • {formatShortChartDate(activeCoord.data.date)}
          </span>
        </div>
        {activeCoord.data.subtitle && (
          <p className="max-w-[160px] truncate text-[10px] font-medium text-[#7DD3FC]">
            {activeCoord.data.subtitle}
          </p>
        )}
      </div>

      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="block overflow-visible"
        role="img"
        aria-label="Attendance Trend Chart"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal Subtle Gridlines & Y Labels */}
        {yTicks.map((tick) => {
          const y = baselineY - (tick / yMax) * chartH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                className="stroke-slate-200/80 dark:stroke-[rgba(148,179,204,0.16)]"
                strokeWidth={1}
              />
              <text
                x={padLeft - 6}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-medium dark:fill-[#7C96AB]"
              >
                {tick}
                {yUnitSuffix}
              </text>
            </g>
          );
        })}

        {/* Area Fill Beneath Spline */}
        {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

        {/* Smooth Cubic Bezier Curve */}
        {coords.length >= 2 && (
          <path
            d={linePath}
            fill="none"
            className="stroke-[#0284C7] dark:stroke-[#7DD3FC]"
            strokeWidth={2.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Dashed Vertical Indicator Line at Selected Point */}
        <line
          x1={activeCoord.x}
          y1={padTop}
          x2={activeCoord.x}
          y2={baselineY}
          className="stroke-[#0284C7]/50 dark:stroke-[#7DD3FC]/55"
          strokeWidth={1.25}
          strokeDasharray="4 4"
        />

        {/* Subtle Point Dots & Active Highlighted Dot */}
        {coords.map((c, idx) => {
          const isActive = idx === resolvedIdx;
          return (
            <g key={c.data.id}>
              {isActive ? (
                <>
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={7}
                    className="fill-[#0284C7]/20 dark:fill-[#7DD3FC]/25"
                  />
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={4.2}
                    className="fill-[#0284C7] stroke-white dark:fill-[#7DD3FC] dark:stroke-[#0F202E]"
                    strokeWidth={2}
                  />
                </>
              ) : (
                coords.length <= 16 && (
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={2.5}
                    className="fill-[#0284C7]/70 dark:fill-[#7DD3FC]/80"
                  />
                )
              )}
            </g>
          );
        })}

        {/* X-Axis Short Date Labels */}
        {xLabelIndices.map((idx) => {
          const c = coords[idx];
          const anchor =
            idx === 0 && coords.length > 1
              ? 'start'
              : idx === coords.length - 1 && coords.length > 1
                ? 'end'
                : 'middle';
          return (
            <text
              key={c.data.id}
              x={c.x}
              y={height - 6}
              textAnchor={anchor}
              className={`text-[10px] font-medium ${
                idx === resolvedIdx
                  ? 'fill-[#0F1E2E] font-semibold dark:fill-[#F8FAFC]'
                  : 'fill-slate-400 dark:fill-[#7C96AB]'
              }`}
            >
              {formatShortChartDate(c.data.date)}
            </text>
          );
        })}
      </svg>
    </div>
  );
};
