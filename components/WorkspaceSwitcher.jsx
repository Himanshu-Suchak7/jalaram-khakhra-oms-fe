"use client";

import React from "react";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "sonner";
import {useRouter} from "next/navigation";
import {Check, ChevronsUpDown} from "@/components/icons";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {TenantBrandAvatar} from "@/components/TenantBrandAvatar";
import {useAuth} from "@/lib/auth-context";
import {getBusiness} from "@/lib/business";
import {haptic} from "@/lib/haptics";

export function WorkspaceSwitcher({compact = false}) {
    const {activeTenant, tenants, switchTenant, switchingTenant, isSuperAdmin, isAdminPortal} = useAuth();
    const queryClient = useQueryClient();
    const router = useRouter();

    const businessQ = useQuery({
        queryKey: [activeTenant?.id, "business"],
        queryFn: getBusiness,
        enabled: !!activeTenant?.id && !isAdminPortal,
        retry: false,
        staleTime: 5 * 60 * 1000,
    });

    const businessName = isAdminPortal
        ? "Platform Admin"
        : (businessQ.data?.business_name || activeTenant?.name || (isSuperAdmin ? "Platform Admin" : "Workspace"));
    const logoUrl = isAdminPortal ? null : (businessQ.data?.logo_url || activeTenant?.logo_url || null);
    const roleLabel = isAdminPortal
        ? "SUPER ADMIN"
        : (activeTenant?.role ? activeTenant.role.toUpperCase() : isSuperAdmin ? "SUPER ADMIN" : "");
    const canSwitch = !isAdminPortal && tenants.length > 1;

    async function handleSelect(tenantId) {
        if (tenantId === activeTenant?.id || switchingTenant) return;
        try {
            haptic("select");
            await switchTenant(tenantId, queryClient);
            toast.success("Switched workspace");
            router.refresh();
        } catch (err) {
            haptic("error");
            toast.error(err.message || "Could not switch workspace");
        }
    }

    const triggerContent = (
        <div className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
            <TenantBrandAvatar name={businessName} logoUrl={logoUrl} size={compact ? "sm" : "md"}/>
            <div className="flex min-w-0 flex-1 flex-col leading-tight">
                <span className="truncate text-sm font-bold sm:text-base">{businessName}</span>
                {roleLabel ? (
                    <span className="truncate text-xs font-medium text-muted-foreground">{roleLabel}</span>
                ) : null}
            </div>
            {canSwitch ? <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground"/> : null}
        </div>
    );

    if (!canSwitch) {
        return <div className="flex min-w-0 items-center px-2 py-2">{triggerContent}</div>;
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    disabled={switchingTenant}
                    className="flex w-full min-w-0 items-center rounded-xl px-2 py-2 transition-colors hover:bg-muted/70 disabled:opacity-60"
                >
                    {triggerContent}
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64">
                <DropdownMenuLabel className="text-xs text-muted-foreground">Workspaces</DropdownMenuLabel>
                <DropdownMenuSeparator/>
                {tenants.map((t) => {
                    const selected = t.id === activeTenant?.id;
                    return (
                        <DropdownMenuItem
                            key={t.id}
                            onClick={() => handleSelect(t.id)}
                            className="flex items-center justify-between gap-2 py-2"
                        >
                            <div className="min-w-0">
                                <p className="truncate font-semibold">{t.name}</p>
                                <p className="text-xs uppercase text-muted-foreground">{t.role}</p>
                            </div>
                            {selected ? <Check className="h-4 w-4 shrink-0 text-blue-600"/> : null}
                        </DropdownMenuItem>
                    );
                })}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
