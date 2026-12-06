"use client";

import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from "@/components/ui/sidebar";
import Link from "next/link";
import Image from "next/image";
import {LogOut, Plus, Sun, Moon, Monitor} from "@/components/icons";
import {usePathname, useRouter} from "next/navigation";
import {useTheme} from "next-themes";
import React from "react";
import {flushSync} from "react-dom";
import {cn} from "@/lib/utils";
import {motion} from "@/components/motion";
import {haptic} from "@/lib/haptics";
import {useQueryClient} from "@tanstack/react-query";
import {clearSavedQueryCache} from "@/lib/query-cache";
import {logout} from "@/lib/auth";
import {useAuth} from "@/lib/auth-context";
import {LanguageSegmented} from "@/components/LanguageSwitch";
import {useT} from "@/lib/i18n";
import {NEW_ORDER_HREF, isActivePath, visibleNavItems} from "@/lib/nav";

const THEMES = [
    {value: "light", icon: Sun, key: "nav.theme.light", spin: {rotate: [0, 180], scale: [0.6, 1.15, 1]}},
    {value: "dark", icon: Moon, key: "nav.theme.dark", spin: {rotate: [-40, 12, 0], scale: [0.6, 1.15, 1]}},
    {value: "system", icon: Monitor, key: "nav.theme.system", spin: {y: [6, -2, 0], scale: [0.6, 1.15, 1]}},
];

const prefersDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Change theme with an iPhone-like reveal: the new colours grow as a circle
 * from the button that was tapped. Falls back to an instant switch.
 */
function useThemeSwitch() {
    const {setTheme} = useTheme();
    return (value, event) => {
        const resolved = value === "system" ? (prefersDark() ? "dark" : "light") : value;
        const willChange = document.documentElement.classList.contains("dark") !== (resolved === "dark");
        if (!willChange || !document.startViewTransition || reducedMotion()) {
            setTheme(value);
            return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        const vt = document.startViewTransition(() => {
            // Apply the class right away so the snapshot has the new colours.
            const root = document.documentElement;
            root.classList.toggle("dark", resolved === "dark");
            root.classList.toggle("light", resolved === "light");
            root.style.colorScheme = resolved;
            flushSync(() => setTheme(value));
        });
        vt.ready.then(() => {
            document.documentElement.animate(
                {clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`]},
                {duration: 560, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", pseudoElement: "::view-transition-new(root)"}
            );
        }).catch(() => {});
    };
}

const noopSubscribe = () => () => {};

function ThemeSwitch() {
    const t = useT();
    const {theme} = useTheme();
    const switchTheme = useThemeSwitch();
    // false on the server, true in the browser: the saved theme is only known there.
    const mounted = React.useSyncExternalStore(noopSubscribe, () => true, () => false);

    return (
        <div className="px-1">
            <p className="px-2 pb-2 text-sm font-semibold text-muted-foreground">{t("nav.theme")}</p>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
                {THEMES.map(({value, icon: Icon, key, spin}) => {
                    const active = mounted && theme === value;
                    return (
                        <button
                            key={value}
                            type="button"
                            onClick={(e) => {
                                if (active) return;
                                haptic("select");
                                switchTheme(value, e);
                            }}
                            aria-pressed={active}
                            className={cn(
                                "relative flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-semibold transition-colors",
                                active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            {active && (
                                <motion.span
                                    layoutId="sidebar-theme-pill"
                                    className="absolute inset-0 rounded-lg bg-background shadow-sm"
                                    transition={{type: "spring", stiffness: 420, damping: 30}}
                                />
                            )}
                            <motion.span
                                className="relative"
                                animate={active ? spin : {rotate: 0, y: 0, scale: 1}}
                                transition={{duration: 0.55, ease: [0.2, 0.8, 0.2, 1]}}
                            >
                                <Icon className="h-4 w-4"/>
                            </motion.span>
                            <span className="relative">{t(key)}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

/**
 * Laptop/monitor (>=1024px): fixed left sidebar.
 * Phone/Fold (<1024px): the same component opens as a slide-in sheet from the bottom bar's "More" tab.
 */
export function AppSidebar() {
    const t = useT();
    const pathname = usePathname();
    const router = useRouter();
    const {user, setAccessToken, setUser} = useAuth();
    const {isMobile, openMobile, setOpenMobile} = useSidebar();
    const queryClient = useQueryClient();
    const items = visibleNavItems(user);

    // Close the phone sheet after navigating.
    React.useEffect(() => {
        if (isMobile && openMobile) setOpenMobile(false);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pathname]);

    async function handleLogout() {
        try {
            await logout();
        } catch {
            // Even if the server call fails, local tokens are cleared below.
        }
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        clearSavedQueryCache();
        queryClient.clear(); // drop everything in memory too: the next person starts clean
        setAccessToken(null);
        setUser(null);
        router.push("/login");
    }

    const linkClass = (active) => cn(
        "h-12 gap-3 rounded-xl px-3 text-base font-semibold transition-colors [&>svg]:size-5",
        "group/nav relative hover:bg-blue-50/70 hover:text-blue-700 dark:hover:bg-blue-900/30 dark:hover:text-blue-300",
        active && "text-blue-700 hover:bg-transparent dark:text-blue-300 dark:hover:bg-transparent data-[active=true]:bg-transparent"
    );

    return (
        <Sidebar>
            <SidebarHeader className="border-b">
                <Link href="/" className="flex items-center gap-3 px-2 py-3">
                    <Image src="/jalaram-bapa-image.png" width={40} height={40} alt="" priority className="rounded-lg"/>
                    <div className="flex min-w-0 flex-col leading-tight">
                        <span className="truncate text-base font-bold">{t("app.name")}</span>
                        <span className="truncate text-sm text-muted-foreground">{t("app.tagline")}</span>
                    </div>
                </Link>
                <Link
                    href={NEW_ORDER_HREF}
                    className="group mx-1 mb-2 flex h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 text-base font-bold text-white shadow-sm transition-colors hover:bg-blue-700"
                >
                    <Plus className="h-5 w-5 transition-transform duration-300 ease-out group-hover:rotate-90"/> {t("nav.newOrder")}
                </Link>
            </SidebarHeader>

            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupContent>
                        <SidebarMenu className="gap-1">
                            {items.map((item) => {
                                const Icon = item.icon;
                                const active = isActivePath(pathname, item.href);
                                return (
                                    <SidebarMenuItem key={item.href}>
                                        <SidebarMenuButton asChild className={linkClass(active)}>
                                            <Link href={item.href} aria-current={active ? "page" : undefined} onClick={() => !active && haptic("select")}>
                                                {active && (
                                                    <motion.span
                                                        layoutId="sidebar-nav-pill"
                                                        className="absolute inset-0 rounded-xl bg-blue-100 dark:bg-blue-900/50"
                                                        transition={{type: "spring", stiffness: 420, damping: 32}}
                                                    />
                                                )}
                                                <motion.span
                                                    className="relative flex transition-transform duration-200 group-hover/nav:-rotate-6 group-hover/nav:scale-110"
                                                    animate={active ? {scale: [1, 1.28, 1], rotate: [0, -10, 0]} : {scale: 1, rotate: 0}}
                                                    transition={{duration: 0.45, ease: [0.2, 0.8, 0.2, 1]}}
                                                >
                                                    <Icon className="size-5"/>
                                                </motion.span>
                                                <span className="relative">{t(item.key)}</span>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                );
                            })}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter className="gap-3 border-t pb-[max(0.5rem,env(safe-area-inset-bottom))]">
                <div className="space-y-2 pb-2">
                    <p className="px-2 text-sm font-semibold text-muted-foreground">{t("lang.title")}</p>
                    <LanguageSegmented layoutId="sidebar-lang-pill"/>
                </div>
                <ThemeSwitch/>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            onClick={handleLogout}
                            className="h-12 gap-3 rounded-xl px-3 text-base font-semibold text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-900/30 [&>svg]:size-5 group/out"
                        >
                            <LogOut className="transition-transform duration-200 group-hover/out:translate-x-0.5"/>
                            <span>{t("nav.logout")}</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
    );
}
