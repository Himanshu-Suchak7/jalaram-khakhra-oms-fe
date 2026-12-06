"use client";

// Quiet, premium building blocks (Apple Wallet / banking-app feel):
// neutral surfaces, hairline dividers, one dark hero card, colour only as small dots.
import Link from "next/link";
import {ChevronRight} from "@/components/icons";
import {cn} from "@/lib/utils";

const DOTS = {
    amber: "bg-amber-500",
    red: "bg-red-500",
    green: "bg-emerald-500",
    blue: "bg-blue-500",
    gray: "bg-zinc-400",
};

export function Dot({tone = "gray", className}) {
    return <span aria-hidden className={cn("inline-block h-2 w-2 shrink-0 rounded-full", DOTS[tone], className)}/>;
}

/** Small muted heading above a group, like iOS Settings. */
export function SectionLabel({children, action}) {
    return (
        <div className="flex items-end justify-between gap-3 px-1 pb-2">
            <h2 className="text-[15px] font-semibold text-muted-foreground">{children}</h2>
            {action}
        </div>
    );
}

/**
 * Featured card for the most important number on a screen: white, hairline border,
 * a soft blue wash in the corner. No dark fills.
 */
export function HeroCard({href, className, children}) {
    const cls = cn(
        "relative block overflow-hidden rounded-[26px] border border-black/[0.06] bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-20px_rgb(37_99_235/0.25)] sm:p-6 dark:border-white/10",
        href && "tap-soft lift",
        className
    );
    const inner = (
        <>
            <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_0%_0%,rgb(59_130_246/0.10),transparent_60%)] dark:bg-[radial-gradient(120%_90%_at_0%_0%,rgb(59_130_246/0.16),transparent_60%)]"/>
            <div className="relative">{children}</div>
        </>
    );
    return href ? <Link href={href} className={cls}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

const CHIPS = {
    blue: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    amber: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
    green: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
    red: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
};

/** KPI: soft coloured icon chip, label, big number, small caption. */
export function KpiCard({href, icon: Icon, tone = "blue", label, value, caption, className}) {
    const cls = cn(
        "group flex min-w-0 flex-col rounded-[22px] border border-black/[0.06] bg-card p-3.5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:p-4 dark:border-white/10",
        href && "tap-soft lift",
        className
    );
    const body = (
        <>
            <span className={cn("icon-chip flex h-9 w-9 items-center justify-center rounded-xl", CHIPS[tone])}>
                <Icon className="icon-wiggle h-[18px] w-[18px]"/>
            </span>
            <span className="mt-3 line-clamp-2 text-[13px] font-medium leading-tight text-muted-foreground">{label}</span>
            <span className="mt-auto pt-0.5 truncate text-[26px] font-semibold leading-tight tracking-tight tabular-nums sm:text-[28px]">{value}</span>
            {caption && <span className="truncate text-[12px] text-muted-foreground">{caption}</span>}
        </>
    );
    return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

/** Plain white tile with hairline border: label, big number, small caption. */
export function StatTile({href, tone, label, value, caption, className}) {
    const cls = cn(
        "flex min-w-0 flex-col gap-1 rounded-[22px] border border-black/[0.06] bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)] dark:border-white/10",
        href && "tap-soft lift",
        className
    );
    const body = (
        <>
            <span className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
                {tone && <Dot tone={tone}/>}
                <span className="truncate">{label}</span>
            </span>
            <span className="truncate text-[28px] font-semibold leading-tight tracking-tight tabular-nums">{value}</span>
            {caption && <span className="truncate text-[13px] text-muted-foreground">{caption}</span>}
        </>
    );
    return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

/** Grouped list with hairline separators between rows. */
export function InsetList({className, children}) {
    return (
        <div className={cn(
            "overflow-hidden rounded-[22px] border border-black/[0.06] bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)] dark:border-white/10",
            "divide-y divide-black/[0.06] dark:divide-white/[0.08]",
            className
        )}>
            {children}
        </div>
    );
}

/**
 * One row: optional leading element, title + subtitle, trailing value, chevron when tappable.
 */
export function ListRow({href, onClick, leading, title, subtitle, value, valueCaption, valueClassName, chevron = !!(href || onClick)}) {
    const content = (
        <>
            {leading}
            <span className="min-w-0 flex-1">
                <span className="block truncate text-[16px] font-medium leading-snug">{title}</span>
                {subtitle && <span className="block truncate text-[13px] text-muted-foreground">{subtitle}</span>}
            </span>
            {(value !== undefined && value !== null) && (
                <span className="shrink-0 text-right">
                    <span className={cn("block text-[16px] font-semibold tabular-nums", valueClassName)}>{value}</span>
                    {valueCaption && <span className="block text-[12px] text-muted-foreground">{valueCaption}</span>}
                </span>
            )}
            {chevron && <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60 transition-transform duration-200 group-hover:translate-x-0.5"/>}
        </>
    );
    const cls = "group flex min-h-[60px] w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40 active:bg-muted/70";
    if (href) return <Link href={href} className={cls}>{content}</Link>;
    if (onClick) return <button type="button" onClick={onClick} className={cls}>{content}</button>;
    return <div className={cls.replace(" hover:bg-muted/40 active:bg-muted/70", "")}>{content}</div>;
}

/** Initial in a soft circle (customers). */
export function Monogram({name}) {
    return (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[15px] font-semibold text-zinc-700 dark:bg-white/10 dark:text-zinc-200">
            {(name || "?").trim().charAt(0).toUpperCase()}
        </span>
    );
}
