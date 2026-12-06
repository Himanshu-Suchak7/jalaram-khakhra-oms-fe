"use client";
import Link from "next/link";
import Image from "next/image";
import {SidebarProvider, SidebarInset} from "@/components/ui/sidebar";
import {AppSidebar} from "@/components/app-sidebar";
import BottomNav from "@/components/BottomNav";
import {useT} from "@/lib/i18n";
import {LanguageButton} from "@/components/LanguageSwitch";

export default function DashboardLayout({children}) {
    const t = useT();
    return (
        <SidebarProvider>
            <AppSidebar/>
            <SidebarInset className="min-w-0 bg-transparent">
                {/* Phone / Fold top bar. Laptop uses the sidebar header instead. */}
                <header
                    className="glass-bar sticky top-0 z-30 flex items-center gap-3 px-4 lg:hidden"
                    style={{paddingTop: "env(safe-area-inset-top)"}}
                >
                    <Link href="/" className="flex h-14 min-w-0 items-center gap-2.5">
                        <Image src="/jalaram-bapa-image.png" width={32} height={32} alt="" priority unoptimized className="rounded-md"/>
                        <span className="truncate text-lg font-bold">{t("app.name")}</span>
                    </Link>
                    <div className="ml-auto shrink-0"><LanguageButton/></div>
                </header>

                {/* @container lets pages size their grids by the space they actually get
                    (the sidebar takes room on laptops), not just by screen width. */}
                <main
                    className="@container mx-auto w-full max-w-7xl flex-1 px-3 pt-4 sm:px-5 lg:px-8 lg:pt-8 lg:pb-10 pb-[calc(7rem+env(safe-area-inset-bottom))]"
                >
                    {children}
                </main>
            </SidebarInset>
            <BottomNav/>
        </SidebarProvider>
    );
}
