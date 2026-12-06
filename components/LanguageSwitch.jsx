"use client";

import {useState} from "react";
import {Check, Languages} from "@/components/icons";
import ResponsiveModal from "@/components/shared/ResponsiveModal";
import {LANGUAGES, useLanguage, useT} from "@/lib/i18n";
import {motion} from "@/components/motion";
import {haptic} from "@/lib/haptics";
import {cn} from "@/lib/utils";

/** Three-way switch (sidebar, login page): ગુજરાતી | हिंदी | English */
export function LanguageSegmented({className, layoutId = "lang-pill"}) {
    const {lang, setLang} = useLanguage();
    return (
        <div role="radiogroup" className={cn("glass grid grid-cols-3 gap-1 rounded-2xl p-1", className)}>
            {LANGUAGES.map((l) => {
                const active = lang === l.code;
                return (
                    <button
                        key={l.code}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        lang={l.code}
                        onClick={() => { if (!active) haptic("select"); setLang(l.code); }}
                        className={cn(
                            "relative h-11 rounded-xl px-1 text-sm font-bold transition-colors",
                            active ? "text-blue-700 dark:text-blue-300" : "text-muted-foreground hover:text-foreground"
                        )}
                    >
                        {active && (
                            <motion.span layoutId={layoutId} className="glass-lens absolute inset-0 rounded-xl"
                                         transition={{type: "spring", stiffness: 420, damping: 28}}/>
                        )}
                        <span className="relative">{l.label}</span>
                    </button>
                );
            })}
        </div>
    );
}

/** Phone top bar: small button -> sheet with three big choices. */
export function LanguageButton() {
    const t = useT();
    const {lang, setLang} = useLanguage();
    const [open, setOpen] = useState(false);
    const current = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

    return (
        <>
            <button
                type="button"
                onClick={() => { haptic("tap"); setOpen(true); }}
                aria-label={t("lang.title")}
                className="glass flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold"
            >
                <Languages className="h-4 w-4"/>
                <span lang={current.code}>{current.short}</span>
            </button>
            <ResponsiveModal open={open} onOpenChange={setOpen} title={t("lang.title")}>
                <div className="grid gap-2 pb-4">
                    {LANGUAGES.map((l) => {
                        const active = lang === l.code;
                        return (
                            <button
                                key={l.code}
                                type="button"
                                lang={l.code}
                                onClick={() => {
                                    haptic("select");
                                    setLang(l.code);
                                    setTimeout(() => setOpen(false), 180);
                                }}
                                className={cn(
                                    "flex h-16 items-center justify-between rounded-2xl border-2 px-5 text-xl font-bold transition-colors",
                                    active ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300" : "border-input hover:border-blue-400"
                                )}
                            >
                                {l.label}
                                {active && <Check className="animate-pop-in h-7 w-7 stroke-[3]"/>}
                            </button>
                        );
                    })}
                </div>
            </ResponsiveModal>
        </>
    );
}
