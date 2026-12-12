"use client";

import {createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore} from "react";
import en from "./en";
import gu from "./gu";
import hi from "./hi";

// gu.js / hi.js are made by `npm run translate` (Sarvam AI). Any line missing there
// falls back to English, so the app never shows a blank.
export const LANGUAGES = [
    {code: "gu", label: "ગુજરાતી", short: "ગુ"},
    {code: "hi", label: "हिंदी", short: "हि"},
    {code: "en", label: "English", short: "En"},
];

const DICTIONARIES = {en, gu, hi};
const STORAGE_KEY = "oms_language";
const CHANGE_EVENT = "oms-language-change";

// The chosen language lives in localStorage; useSyncExternalStore reads it without
// hydration mismatches (server always renders English, the phone then switches).
function subscribe(callback) {
    window.addEventListener("storage", callback);
    window.addEventListener(CHANGE_EVENT, callback);
    return () => {
        window.removeEventListener("storage", callback);
        window.removeEventListener(CHANGE_EVENT, callback);
    };
}

function getSnapshot() {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved && DICTIONARIES[saved] ? saved : "en";
}

const getServerSnapshot = () => "en";

const LanguageContext = createContext({lang: "en", setLang: () => {}});

export function LanguageProvider({children}) {
    const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

    useEffect(() => {
        document.documentElement.lang = lang;
    }, [lang]);

    const setLang = useCallback((code) => {
        if (!DICTIONARIES[code]) return;
        localStorage.setItem(STORAGE_KEY, code);
        window.dispatchEvent(new Event(CHANGE_EVENT));
    }, []);

    const value = useMemo(() => ({lang, setLang}), [lang, setLang]);
    return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
    return useContext(LanguageContext);
}

// Product units in each language. Units not listed show as typed ("tin", "jar", ...).
const KG_WORD = {gu: "કિલો", hi: "किलो"};
const UNIT_WORDS = {
    gu: {kg: "કિલો", piece: "નંગ", pieces: "નંગ", pcs: "નંગ", packet: "પેકેટ", box: "બોક્સ", dozen: "ડઝન", gram: "ગ્રામ", litre: "લિટર", liter: "લિટર"},
    hi: {kg: "किलो", piece: "नग", pieces: "नग", pcs: "नग", packet: "पैकेट", box: "बॉक्स", dozen: "दर्जन", gram: "ग्राम", litre: "लीटर", liter: "लीटर"},
};

export function unitName(lang, unit) {
    const u = String(unit || "kg").toLowerCase();
    return UNIT_WORDS[lang]?.[u] ?? u;
}

/**
 * Returns t(key, vars). Example: t("stock.addButton", {qty: 5}) -> "Add 5 kg".
 * vars.unit swaps the "kg" in the text for that unit: t("stock.addButton", {qty: 5, unit: "piece"}) -> "Add 5 piece".
 */
export function useT() {
    const {lang} = useContext(LanguageContext);
    return useCallback((key, vars) => {
        let text = DICTIONARIES[lang]?.[key] ?? en[key] ?? key;
        if (vars) {
            for (const [k, v] of Object.entries(vars)) {
                if (k !== "unit") text = text.replaceAll(`{${k}}`, String(v));
            }
            const unit = String(vars.unit || "kg").toLowerCase();
            if (unit !== "kg") {
                const label = unitName(lang, unit);
                text = text.replace(/\bkg\b/g, label);
                if (KG_WORD[lang]) text = text.replaceAll(KG_WORD[lang], label);
            }
        }
        return text;
    }, [lang]);
}
