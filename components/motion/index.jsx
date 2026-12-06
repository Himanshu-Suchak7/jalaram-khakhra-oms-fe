"use client";

import {useEffect, useRef, useState} from "react";
import {animate, motion, MotionConfig} from "motion/react";

// One feel for the whole app: quick, soft springs (like iOS / One UI).
export const SPRING = {type: "spring", stiffness: 520, damping: 38, mass: 0.8};
export const SPRING_SOFT = {type: "spring", stiffness: 300, damping: 30};
export const EASE_OUT = [0.2, 0.8, 0.2, 1];

/** Turns animations down when the phone's "reduce motion" setting is on. */
export function MotionProvider({children}) {
    return <MotionConfig reducedMotion="user" transition={SPRING}>{children}</MotionConfig>;
}

/**
 * List items slide up one after another when a list first shows.
 * Only the first ~12 are staggered so long lists still appear instantly.
 */
export function FadeInItem({index = 0, children, className, as = "div"}) {
    const Comp = motion[as] ?? motion.div;
    return (
        <Comp
            // min-w-0: in grids, let the card shrink to the screen (long Gujarati/Hindi names at 320px).
            className={className ? `min-w-0 ${className}` : "min-w-0"}
            initial={{opacity: 0, y: 14, scale: 0.98}}
            animate={{opacity: 1, y: 0, scale: 1}}
            transition={{duration: 0.32, ease: EASE_OUT, delay: Math.min(index, 12) * 0.035}}
        >
            {children}
        </Comp>
    );
}

/** Money/kg that counts to the new value and gives a small bump when it changes. */
export function AnimatedNumber({value, format = (v) => String(v), className, duration = 0.45}) {
    const target = Number(value) || 0;
    const [shown, setShown] = useState(target);
    const [bumpKey, setBumpKey] = useState(0);
    const from = useRef(target);

    useEffect(() => {
        if (from.current === target) return;
        const controls = animate(from.current, target, {
            duration,
            ease: EASE_OUT,
            onUpdate: (v) => setShown(v),
            onComplete: () => setBumpKey((k) => k + 1),
        });
        from.current = target;
        return () => controls.stop();
    }, [target, duration]);

    return (
        <span key={bumpKey} className={`inline-block tabular-nums ${bumpKey ? "animate-bump" : ""} ${className || ""}`}>
            {format(Math.round(shown * 100) / 100)}
        </span>
    );
}

export {motion, AnimatePresence, LayoutGroup} from "motion/react";
