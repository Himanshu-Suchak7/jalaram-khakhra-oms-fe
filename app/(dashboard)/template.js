"use client";

import {motion} from "motion/react";

// Every screen slides in softly, like opening a screen in a native app.
export default function DashboardTemplate({children}) {
    return (
        <motion.div
            initial={{opacity: 0, y: 10}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.28, ease: [0.2, 0.8, 0.2, 1]}}
        >
            {children}
        </motion.div>
    );
}
