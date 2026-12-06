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

/**
 * Returns t(key, vars). Example: t("stock.addButton", {qty: 5}) -> "Add 5 kg".
 */
export function useT() {
    const {lang} = useContext(LanguageContext);
    return useCallback((key, vars) => {
        let text = DICTIONARIES[lang]?.[key] ?? en[key] ?? key;
        if (vars) {
            for (const [k, v] of Object.entries(vars)) {
                text = text.replaceAll(`{${k}}`, String(v));
            }
        }
        return text;
    }, [lang]);
}
