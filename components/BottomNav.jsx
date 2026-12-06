"use client";

import Link from "next/link";
import {usePathname} from "next/navigation";
import {Menu, Plus} from "@/components/icons";
import {cn} from "@/lib/utils";
import {useT} from "@/lib/i18n";
import {useSidebar} from "@/components/ui/sidebar";
import {NAV_ITEMS, NEW_ORDER_HREF, isActivePath} from "@/lib/nav";
import {motion} from "@/components/motion";
import {haptic} from "@/lib/haptics";

const tabs = NAV_ITEMS.filter((i) => i.mobileTab);

function Tab({href, icon: Icon, label, active}) {
    return (
        <Link
            href={href}
            onClick={() => haptic("select")}
            aria-current={active ? "page" : undefined}
            className={cn(
                "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 pt-2 pb-1.5 text-[13px] font-semibold leading-none transition-colors",
                active ? "text-blue-600 dark:text-blue-400" : "text-muted-foreground active:text-foreground"
            )}
        >
            <span className="relative flex h-8 w-14 items-center justify-center">
                {/* The highlight pill glides to the tapped tab (One UI / iOS style). */}
                {active && (
                    <motion.span
                        layoutId="bottom-nav-pill"
                        className="glass-lens absolute inset-0 rounded-full"
                        // Slight overshoot = the "liquid" wobble when it lands.
                        transition={{type: "spring", stiffness: 420, damping: 26, mass: 0.9}}
                    />
                )}
                <motion.span
                    className="relative"
                    animate={active ? {scale: [1, 1.18, 1], y: [0, -2, 0]} : {scale: 1, y: 0}}
                    transition={{duration: 0.35, ease: [0.2, 0.8, 0.2, 1]}}
                >
                    <Icon className={cn("h-6 w-6", active && "stroke-[2.5]")}/>
                </motion.span>
            </span>
            <span className="max-w-full truncate px-0.5">{label}</span>
        </Link>
    );
}

/**
 * Phone / Fold bottom bar (<1024px). Five equal slots so it fits a 320px screen:
 * Home · Orders · [+ New Order] · Products · More
 */
export default function BottomNav() {
    const t = useT();
    const pathname = usePathname();
    const {setOpenMobile} = useSidebar();
    const onNewOrder = pathname === NEW_ORDER_HREF;

    const [home, orders, products] = tabs;

    return (
        <nav
            aria-label="Main"
            className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 lg:hidden"
            style={{paddingBottom: "max(0.6rem, env(safe-area-inset-bottom))"}}
        >
            {/* Floating liquid-glass capsule (iOS 26 / One UI style). */}
            <motion.div
                initial={{y: 90, opacity: 0}}
                animate={{y: 0, opacity: 1}}
                transition={{type: "spring", stiffness: 260, damping: 26, delay: 0.1}}
                className="glass pointer-events-auto mx-auto flex h-[4.25rem] max-w-md items-stretch rounded-[2.1rem] px-1"
            >
                <Tab href={home.href} icon={home.icon} label={t(home.key)} active={isActivePath(pathname, home.href)}/>
                <Tab href={orders.href} icon={orders.icon} label={t(orders.key)}
                     active={!onNewOrder && isActivePath(pathname, orders.href)}/>

                <div className="flex min-w-0 flex-1 items-start justify-center">
                    <Link
                        href={NEW_ORDER_HREF}
                        onClick={() => haptic("select")}
                        aria-label={t("nav.newOrder")}
                        className={cn(
                            "-mt-4 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-b from-blue-500 to-blue-700 text-white shadow-lg shadow-blue-600/40 ring-4 ring-white/60 transition-transform active:scale-90 dark:ring-white/10 [box-shadow:inset_0_1px_0_rgb(255_255_255/0.45),0_10px_24px_-6px_rgb(37_99_235/0.55)]",
                            onNewOrder && "bg-blue-700"
                        )}
                    >
                        <motion.span animate={{rotate: onNewOrder ? 90 : 0}} transition={{type: "spring", stiffness: 400, damping: 22}}>
                            <Plus className="h-8 w-8 stroke-[2.5]"/>
                        </motion.span>
                    </Link>
                </div>

                <Tab href={products.href} icon={products.icon} label={t(products.key)}
                     active={isActivePath(pathname, products.href)}/>
                <button
                    type="button"
                    onClick={() => { haptic("select"); setOpenMobile(true); }}
                    className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 pt-2 pb-1.5 text-[13px] font-semibold leading-none text-muted-foreground active:text-foreground"
                >
                    <span className="flex h-8 w-14 items-center justify-center"><Menu className="h-6 w-6"/></span>
                    <span className="max-w-full truncate px-0.5">{t("nav.more")}</span>
                </button>
            </motion.div>
        </nav>
    );
}
