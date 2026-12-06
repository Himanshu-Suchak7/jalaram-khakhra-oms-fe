"use client";
import {Search, X} from "@/components/icons";
import {useT} from "@/lib/i18n";

export default function SearchBox({value, onChange, placeholder, inputMode}) {
    const t = useT();
    return (
        <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"/>
            <input
                type="search"
                inputMode={inputMode}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="h-14 w-full rounded-2xl border-2 border-input bg-background pl-12 pr-12 text-lg outline-none transition-colors focus:border-blue-500 [&::-webkit-search-cancel-button]:hidden"
            />
            {value && (
                <button
                    type="button"
                    onClick={() => onChange("")}
                    aria-label={t("common.close")}
                    className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
                >
                    <X className="h-5 w-5"/>
                </button>
            )}
        </div>
    );
}
