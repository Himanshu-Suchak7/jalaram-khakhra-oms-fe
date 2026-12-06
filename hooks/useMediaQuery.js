"use client";
import {useEffect, useState} from "react";

/** True when the media query matches. Returns `initial` until mounted (avoids hydration mismatch). */
export function useMediaQuery(query, initial = false) {
    const [matches, setMatches] = useState(initial);

    useEffect(() => {
        const mql = window.matchMedia(query);
        const update = () => setMatches(mql.matches);
        update();
        mql.addEventListener("change", update);
        return () => mql.removeEventListener("change", update);
    }, [query]);

    return matches;
}

/** Phone-sized screen (<768px): use bottom sheets and thumb-friendly layouts. */
export function usePhone() {
    return useMediaQuery("(max-width: 767px)");
}
