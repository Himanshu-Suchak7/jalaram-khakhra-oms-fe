"use client";
import {useId} from "react";
import {cn} from "@/lib/utils";
import {motion} from "@/components/motion";
import {haptic} from "@/lib/haptics";

const TONES = {
    red: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
    orange: "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
    neutral: "bg-muted",
};

/**
 * options: [{key, label, count, tone: "red" | "orange" | "neutral"}]
 * Scrolls sideways on very narrow phones instead of wrapping.
 */
export default function FilterChips({options, value, onChange, loading}) {
    const group = useId();
    return (
        <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0 [scrollbar-width:none]">
            {options.map((o) => {
                const active = value === o.key;
                const showCount = o.count !== undefined;
                return (
                    <button
                        key={o.key}
                        type="button"
                        onClick={() => { if (!active) haptic("select"); onChange(o.key); }}
                        aria-pressed={active}
                        className={cn(
                            "relative flex h-11 shrink-0 items-center gap-1.5 rounded-full border-2 px-3 text-base font-semibold transition-colors duration-200 sm:gap-2 sm:px-4",
                            active
                                ? "border-transparent text-white"
                                : "border-input bg-background text-foreground hover:border-blue-400"
                        )}
                    >
                        {active && (
                            <motion.span
                                layoutId={`chip-${group}`}
                                className="absolute -inset-[2px] rounded-full bg-blue-600"
                                transition={{type: "spring", stiffness: 500, damping: 38}}
                            />
                        )}
                        <span className="relative">{o.label}</span>
                        {showCount && (
                            <span className={cn(
                                "relative min-w-6 rounded-full px-1.5 text-sm tabular-nums",
                                active ? "bg-white/25" : (o.count > 0 ? TONES[o.tone || "neutral"] : TONES.neutral)
                            )}>
                                {loading ? "–" : o.count}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}
