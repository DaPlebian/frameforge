/*
    HorizontalBarChart.tsx

    Purpose:
    Displays a list of values as horizontal bars, using the Recharts library.

    Responsibilities:
    - Draw one bar per row, with its label on the left and its value on the right.
    - Show a row's tooltip text when the user hovers over its bar.

    Properties:
    - rows: The bars to draw, from top to bottom.
    - unit: Optional. Text added after each value (e.g. "%").
    - maxValue: Optional. The value a full-width bar represents (e.g. 100 for percentages).
*/

// imports the chart pieces from the Recharts library
import { Bar, BarChart, Tooltip, XAxis, YAxis } from "recharts";

// imports the ChartRow type
import type { ChartRow } from "../utils/analytics.ts";

// the color of every bar (FrameForge's violet)
const BAR_COLOR = "#8b5cf6";

// the height of each row, in pixels
const ROW_HEIGHT = 40;

// defines the information this component receives
interface HorizontalBarChartProps {
    rows: ChartRow[];
    unit?: string;
    maxValue?: number;
}

// defines the HorizontalBarChart component
function HorizontalBarChart({ rows, unit = "", maxValue }: HorizontalBarChartProps) {
    return (
        <BarChart
            data={rows}
            layout="vertical"
            responsive
            style={{ width: "100%", height: rows.length * ROW_HEIGHT }}
            margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
        >
            {/* Length Axis: hidden, because every row shows its own value */}
            <XAxis
                type="number"
                hide
                allowDecimals={false}
                domain={[0, maxValue ?? ((dataMax: number) => Math.max(dataMax, 1))]}
            />

            {/* Label Axis: each row's label, on the left */}
            <YAxis
                type="category"
                dataKey="label"
                width={130}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#94a3b8", fontSize: 12 }}
            />

            {/* Value Axis: each row's value, in a column on the right (0 included) */}
            <YAxis
                yAxisId="values"
                orientation="right"
                type="category"
                dataKey="label"
                width={48}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#e2e8f0", fontSize: 12 }}
                tickFormatter={(_label, index) => `${rows[index].value}${unit}`}
            />

            {/* Tooltip: shows the hovered row's tooltip text */}
            <Tooltip
                cursor={{ fill: "rgba(255, 255, 255, 0.04)" }}
                content={({ active, payload }) => {
                    const row = payload?.[0]?.payload as ChartRow | undefined;
                    if (!active || !row) return null;

                    return (
                        <div className="rounded-lg border border-white/10 bg-[#11121A] px-3 py-2 text-xs shadow-lg">
                            <p className="font-semibold text-slate-100">{row.tooltip}</p>
                            <p className="mt-0.5 text-slate-400">{row.label}</p>
                        </div>
                    );
                }}
            />

            {/* Bars: rounded at the end, square where they start */}
            <Bar dataKey="value" fill={BAR_COLOR} barSize={16} radius={[0, 4, 4, 0]} />
        </BarChart>
    );
}

// makes the HorizontalBarChart component available to other files
export default HorizontalBarChart;