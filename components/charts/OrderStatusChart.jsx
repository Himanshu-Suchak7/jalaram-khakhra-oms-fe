"use client";

import {Cell, Pie, PieChart, ResponsiveContainer} from "recharts";
import {AnimatedNumber} from "@/components/motion";

/**
 * Ring chart of orders by status with the total in the middle.
 * slices: [{key, label, value, color}]
 */
export default function OrderStatusChart({slices, totalLabel}) {
    const total = slices.reduce((s, x) => s + x.value, 0);
    const nonZero = slices.filter((x) => x.value > 0);
    const data = nonZero.length ? nonZero : [{key: "none", value: 1, color: "var(--muted)"}];

    return (
        <div className="flex flex-col items-center gap-5 @md:flex-row @md:gap-6">
            <div className="relative h-[168px] w-[168px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie data={data} dataKey="value" innerRadius="72%" outerRadius="100%" paddingAngle={nonZero.length > 1 ? 2 : 0}
                             cornerRadius={6} stroke="none" startAngle={90} endAngle={-270} isAnimationActive animationDuration={700}>
                            {data.map((d) => <Cell key={d.key} fill={d.color}/>)}
                        </Pie>
                    </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[30px] font-semibold leading-none tracking-tight tabular-nums"><AnimatedNumber value={total}/></span>
                    <span className="mt-1 text-[12px] text-muted-foreground">{totalLabel}</span>
                </div>
            </div>
            <ul className="w-full min-w-0 space-y-1">
                {slices.map((s) => (
                    <li key={s.key} className="flex items-center gap-3 rounded-xl px-2 py-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{background: s.color}}/>
                        <span className="min-w-0 flex-1 truncate text-[15px]">{s.label}</span>
                        <span className="text-[15px] font-semibold tabular-nums">{s.value}</span>
                        <span className="w-10 text-right text-[13px] tabular-nums text-muted-foreground">
                            {total ? Math.round((s.value / total) * 100) : 0}%
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
