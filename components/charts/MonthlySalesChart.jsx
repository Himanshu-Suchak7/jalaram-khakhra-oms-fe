"use client";

import {Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis} from "recharts";
import {formatRupees} from "@/lib/stock";

/** Bars for the last few months; the current month is the strong blue one. points: [{label, value, current}] */
export default function MonthlySalesChart({points, emptyText}) {
    if (!points.some((p) => p.value > 0)) {
        return <p className="flex h-[180px] items-center justify-center text-center text-[15px] text-muted-foreground">{emptyText}</p>;
    }
    return (
        <div className="h-[180px] sm:h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={points} margin={{top: 8, right: 0, left: 0, bottom: 0}}>
                    <XAxis dataKey="label" axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={2}
                           tick={{fill: "var(--muted-foreground)", fontSize: 11}}/>
                    <Tooltip
                        cursor={{fill: "var(--muted)", radius: 10}}
                        formatter={(v) => [formatRupees(v), ""]}
                        separator=""
                        contentStyle={{borderRadius: 14, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", boxShadow: "0 8px 24px -12px rgb(0 0 0 / .3)"}}
                    />
                    <Bar dataKey="value" radius={[8, 8, 3, 3]} maxBarSize={36} animationDuration={700}>
                        {points.map((p) => <Cell key={p.label} fill={p.current ? "#2563eb" : "rgb(37 99 235 / 0.22)"}/>)}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
