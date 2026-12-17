"use client";

import {useState} from "react";
import {CalendarDays} from "@/components/icons";
import {Button} from "@/components/ui/button";
import {Calendar} from "@/components/ui/calendar";
import {Popover, PopoverContent, PopoverTrigger} from "@/components/ui/popover";
import {Tabs, TabsList, TabsTrigger} from "@/components/ui/tabs";
import {useLanguage, useT} from "@/lib/i18n";
import {formatDate} from "@/lib/format";
import {haptic} from "@/lib/haptics";

export const PERIOD_OPTIONS = [
    {key: "today", label: "profit.period.today"},
    {key: "month", label: "profit.period.month"},
    {key: "all", label: "profit.period.all"},
    {key: "custom", label: "profit.period.custom"},
];

export function todayIstIso() {
    return new Date().toLocaleDateString("en-CA", {timeZone: "Asia/Kolkata"});
}

export function monthStartIstIso() {
    return `${todayIstIso().slice(0, 8)}01`;
}

function parseIsoDate(iso) {
    if (!iso) return undefined;
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d);
}

function toIsoDate(date) {
    if (!date) return "";
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

/** Convert active period + custom dates into {from_date, to_date} query params. */
export function getPeriodDates(period, customFrom, customTo) {
    if (period === "today") {
        const d = todayIstIso();
        return {from_date: d, to_date: d};
    }
    if (period === "month") {
        return {from_date: monthStartIstIso(), to_date: todayIstIso()};
    }
    if (period === "custom") {
        const out = {};
        if (customFrom) out.from_date = customFrom;
        if (customTo) out.to_date = customTo;
        return out;
    }
    return {};
}

export default function PeriodFilter({
    period,
    onPeriodChange,
    fromDate,
    toDate,
    onFromDateChange,
    onToDateChange,
}) {
    const t = useT();
    const {lang} = useLanguage();
    const [open, setOpen] = useState(false);

    const selectedRange = {
        from: parseIsoDate(fromDate),
        to: parseIsoDate(toDate),
    };
    const maxDate = parseIsoDate(todayIstIso());

    const rangeLabel = fromDate
        ? toDate && toDate !== fromDate
            ? `${formatDate(fromDate, lang)} – ${formatDate(toDate, lang)}`
            : formatDate(fromDate, lang)
        : t("profit.period.custom");

    return (
        <div className="space-y-3">
            <Tabs
                value={period}
                onValueChange={(next) => {
                    if (next !== period) haptic("select");
                    onPeriodChange(next);
                    if (next === "custom") setOpen(true);
                }}
                className="w-full sm:max-w-lg"
            >
                <TabsList className="flex h-12 w-full items-center justify-start gap-1 overflow-x-auto rounded-2xl p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {PERIOD_OPTIONS.map((p) => (
                        <TabsTrigger
                            key={p.key}
                            value={p.key}
                            onClick={() => {
                                if (p.key === "custom") setOpen(true);
                            }}
                            className="h-10 shrink-0 flex-none whitespace-nowrap rounded-xl px-3.5 text-[14px] font-semibold sm:text-[15px]"
                        >
                            {t(p.label)}
                        </TabsTrigger>
                    ))}
                </TabsList>
            </Tabs>

            {period === "custom" && (
                <Popover open={open} onOpenChange={setOpen}>
                    <PopoverTrigger asChild>
                        <Button
                            type="button"
                            variant="outline"
                            className="h-11 w-full justify-start gap-2.5 rounded-xl bg-card px-3.5 text-[15px] font-medium sm:max-w-lg"
                        >
                            <CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground"/>
                            <span className="truncate">{rangeLabel}</span>
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent align="start" className="w-auto p-0">
                        <Calendar
                            mode="range"
                            defaultMonth={selectedRange.from || maxDate}
                            selected={selectedRange}
                            onSelect={(range) => {
                                onFromDateChange(toIsoDate(range?.from));
                                onToDateChange(toIsoDate(range?.to || range?.from));
                            }}
                            disabled={{after: maxDate}}
                            numberOfMonths={1}
                        />
                    </PopoverContent>
                </Popover>
            )}
        </div>
    );
}
