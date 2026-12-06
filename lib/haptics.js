// Tiny vibrations like native apps. Works on Android (Samsung); iPhone browsers
// ignore it silently. Never throws.
const PATTERNS = {
    tap: 8,
    select: 12,
    success: [14, 60, 22],
    warning: [30, 40, 30],
    error: [40, 50, 40, 50, 40],
};

export function haptic(kind = "tap") {
    try {
        if (typeof navigator === "undefined" || !navigator.vibrate) return;
        if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
        navigator.vibrate(PATTERNS[kind] ?? PATTERNS.tap);
    } catch {
        /* not supported */
    }
}
