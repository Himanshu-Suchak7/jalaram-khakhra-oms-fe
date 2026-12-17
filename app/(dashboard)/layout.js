"use client";
import {SidebarProvider, SidebarInset} from "@/components/ui/sidebar";
import {AppSidebar} from "@/components/app-sidebar";
import BottomNav from "@/components/BottomNav";
import {LanguageButton} from "@/components/LanguageSwitch";
import {WorkspaceSwitcher} from "@/components/WorkspaceSwitcher";
import {useAuth} from "@/lib/auth-context";

export default function DashboardLayout({children}) {
    const {activeTenant, workspaceEpoch, switchingTenant, isAdminPortal} = useAuth();
    return (
        <SidebarProvider>
            <AppSidebar/>
            <SidebarInset className="min-w-0 bg-transparent">
                <header
                    className="glass-bar sticky top-0 z-30 flex items-center gap-3 px-3 lg:hidden"
                    style={{paddingTop: "env(safe-area-inset-top)"}}
                >
                    <div className="min-w-0 flex-1 py-1">
                        <WorkspaceSwitcher compact/>
                    </div>
                    <div className="ml-auto shrink-0"><LanguageButton/></div>
                </header>

                <main
                    key={`${activeTenant?.id || "platform"}-${workspaceEpoch}`}
                    className="@container mx-auto w-full max-w-7xl flex-1 px-3 pt-4 sm:px-5 lg:px-8 lg:pt-8 lg:pb-10 pb-[calc(7rem+env(safe-area-inset-bottom))]"
                >
                    {switchingTenant ? (
                        <div className="flex min-h-[40vh] items-center justify-center text-sm font-medium text-muted-foreground">
                            Switching workspace...
                        </div>
                    ) : children}
                </main>
            </SidebarInset>
            {activeTenant && !isAdminPortal ? <BottomNav/> : null}
        </SidebarProvider>
    );
}
