"use client";

import {useMemo, useState} from "react";
import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "sonner";
import {
    Building2,
    CheckCircle2,
    Plus,
    ShieldCheck,
    Users,
    WhatsApp,
} from "@/components/icons";
import {AnimatedNumber, FadeInItem} from "@/components/motion";
import {InsetList, KpiCard} from "@/components/premium";
import {TenantBrandAvatar} from "@/components/TenantBrandAvatar";
import FilterChips from "@/components/shared/FilterChips";
import PageHeader from "@/components/shared/PageHeader";
import ResponsiveModal from "@/components/shared/ResponsiveModal";
import SearchBox from "@/components/shared/SearchBox";
import StatusBadge from "@/components/shared/StatusBadge";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {Skeleton} from "@/components/ui/skeleton";
import {Switch} from "@/components/ui/switch";
import {haptic} from "@/lib/haptics";
import {useAuth} from "@/lib/auth-context";
import {
    addTenantMember,
    createTenant,
    listAuditLogs,
    listTenantMembers,
    listTenants,
    removeTenantMember,
    updateTenant,
    updateTenantMember,
} from "@/lib/admin-tenants";
import {cn} from "@/lib/utils";

const BLUE_BTN =
    "h-12 rounded-2xl bg-gradient-to-b from-blue-500 to-blue-700 px-5 text-base font-bold text-white shadow-md shadow-blue-600/20 hover:from-blue-600 hover:to-blue-700 disabled:opacity-60";

const INPUT_CLS = "h-12 rounded-xl border-2 border-input bg-background text-base focus-visible:border-blue-500 focus-visible:ring-0";

export default function SuperAdminPage() {
    const {isSuperAdmin, refreshProfile} = useAuth();
    const qc = useQueryClient();

    const [view, setView] = useState("tenants");
    const [statusFilter, setStatusFilter] = useState("all");
    const [search, setSearch] = useState("");
    const [createOpen, setCreateOpen] = useState(false);
    const [membersTenant, setMembersTenant] = useState(null);

    const [newName, setNewName] = useState("");
    const [newSlug, setNewSlug] = useState("");
    const [newWa, setNewWa] = useState(false);
    const [newLogo, setNewLogo] = useState(null);
    const [adminName, setAdminName] = useState("");
    const [adminPhone, setAdminPhone] = useState("");
    const [adminPassword, setAdminPassword] = useState("");

    const [memberPhone, setMemberPhone] = useState("");
    const [memberName, setMemberName] = useState("");
    const [memberPassword, setMemberPassword] = useState("");
    const [memberRole, setMemberRole] = useState("admin");

    const tenantsQ = useQuery({
        queryKey: ["platform", "tenants"],
        queryFn: listTenants,
        enabled: isSuperAdmin,
    });

    const logsQ = useQuery({
        queryKey: ["platform", "audit-logs"],
        queryFn: () => listAuditLogs(),
        enabled: isSuperAdmin,
    });

    const membersQ = useQuery({
        queryKey: ["platform", "tenant-members", membersTenant?.id],
        queryFn: () => listTenantMembers(membersTenant.id),
        enabled: isSuperAdmin && !!membersTenant?.id,
    });

    const createMut = useMutation({
        mutationFn: () =>
            createTenant({
                name: newName.trim(),
                ...(newSlug.trim() ? {slug: newSlug.trim()} : {}),
                whatsapp_enabled: newWa,
                ...(newLogo ? {logo: newLogo} : {}),
                ...(adminPhone.trim()
                    ? {
                        admin_phone_number: adminPhone.trim(),
                        ...(adminName.trim() ? {admin_name: adminName.trim()} : {}),
                        ...(adminPassword ? {admin_password: adminPassword} : {}),
                    }
                    : {}),
            }),
        onSuccess: async () => {
            haptic("success");
            toast.success("Tenant created");
            setCreateOpen(false);
            setNewName("");
            setNewSlug("");
            setNewWa(false);
            setNewLogo(null);
            setAdminName("");
            setAdminPhone("");
            setAdminPassword("");
            qc.invalidateQueries({queryKey: ["platform", "tenants"]});
            qc.invalidateQueries({queryKey: ["platform", "audit-logs"]});
            await refreshProfile().catch(() => {});
        },
        onError: (err) => {
            haptic("error");
            toast.error(err.message);
        },
    });

    const toggleMut = useMutation({
        mutationFn: ({tenantId, patch}) => updateTenant(tenantId, patch),
        onSuccess: async () => {
            haptic("success");
            toast.success("Tenant updated");
            qc.invalidateQueries({queryKey: ["platform", "tenants"]});
            qc.invalidateQueries({queryKey: ["platform", "audit-logs"]});
            await refreshProfile().catch(() => {});
        },
        onError: (err) => {
            haptic("error");
            toast.error(err.message);
        },
    });

    const addMemberMut = useMutation({
        mutationFn: () =>
            addTenantMember(membersTenant.id, {
                phone_number: memberPhone.trim(),
                role: memberRole,
                ...(memberName.trim() ? {name: memberName.trim()} : {}),
                ...(memberPassword ? {password: memberPassword} : {}),
            }),
        onSuccess: async () => {
            haptic("success");
            toast.success("Member assigned");
            setMemberPhone("");
            setMemberName("");
            setMemberPassword("");
            setMemberRole("admin");
            qc.invalidateQueries({queryKey: ["platform", "tenant-members", membersTenant?.id]});
            qc.invalidateQueries({queryKey: ["platform", "tenants"]});
            await refreshProfile().catch(() => {});
        },
        onError: (err) => {
            haptic("error");
            toast.error(err.message);
        },
    });

    const updateMemberMut = useMutation({
        mutationFn: ({userId, patch}) => updateTenantMember(membersTenant.id, userId, patch),
        onSuccess: async () => {
            haptic("success");
            toast.success("Membership updated");
            qc.invalidateQueries({queryKey: ["platform", "tenant-members", membersTenant?.id]});
            await refreshProfile().catch(() => {});
        },
        onError: (err) => {
            haptic("error");
            toast.error(err.message);
        },
    });

    const removeMemberMut = useMutation({
        mutationFn: (userId) => removeTenantMember(membersTenant.id, userId),
        onSuccess: async () => {
            haptic("success");
            toast.success("Member removed");
            qc.invalidateQueries({queryKey: ["platform", "tenant-members", membersTenant?.id]});
            qc.invalidateQueries({queryKey: ["platform", "tenants"]});
            await refreshProfile().catch(() => {});
        },
        onError: (err) => {
            haptic("error");
            toast.error(err.message);
        },
    });

    const tenants = useMemo(() => tenantsQ.data?.tenants ?? [], [tenantsQ.data]);
    const logs = useMemo(() => logsQ.data?.logs ?? [], [logsQ.data]);
    const members = useMemo(() => membersQ.data?.members ?? [], [membersQ.data]);

    const stats = useMemo(() => {
        const active = tenants.filter((t) => t.is_active).length;
        const waOn = tenants.filter((t) => t.whatsapp_enabled).length;
        const totalMembers = tenants.reduce((sum, t) => sum + Number(t.members_count || 0), 0);
        return {total: tenants.length, active, waOn, totalMembers};
    }, [tenants]);

    const filteredTenants = useMemo(() => {
        const q = search.trim().toLowerCase();
        return tenants.filter((t) => {
            if (statusFilter === "active" && !t.is_active) return false;
            if (statusFilter === "inactive" && t.is_active) return false;
            if (q && !t.name.toLowerCase().includes(q) && !t.slug.toLowerCase().includes(q)) return false;
            return true;
        });
    }, [tenants, statusFilter, search]);

    if (!isSuperAdmin) {
        return (
            <div className="py-20 text-center">
                <ShieldCheck className="mx-auto mb-3 h-10 w-10 text-blue-600"/>
                <p className="text-lg font-semibold text-muted-foreground">
                    Platform super-admin access required.
                </p>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-6xl space-y-6">
            <FadeInItem>
                <PageHeader
                    title="Platform Tenants"
                    description="Create businesses, manage workspace access, and toggle WhatsApp availability."
                    buttonContent="Create Tenant"
                    buttonIcon={Plus}
                    onButtonClick={() => { haptic("tap"); setCreateOpen(true); }}
                />
            </FadeInItem>

            <FadeInItem index={1} className="grid grid-cols-2 gap-3 @3xl:grid-cols-4">
                <KpiCard
                    icon={Building2}
                    tone="blue"
                    label="Total Tenants"
                    value={tenantsQ.isLoading ? "–" : <AnimatedNumber value={stats.total}/>}
                />
                <KpiCard
                    icon={CheckCircle2}
                    tone="green"
                    label="Active Workspaces"
                    value={tenantsQ.isLoading ? "–" : <AnimatedNumber value={stats.active}/>}
                />
                <KpiCard
                    icon={WhatsApp}
                    tone="blue"
                    label="WhatsApp Enabled"
                    value={tenantsQ.isLoading ? "–" : <AnimatedNumber value={stats.waOn}/>}
                />
                <KpiCard
                    icon={Users}
                    tone="amber"
                    label="Active Memberships"
                    value={tenantsQ.isLoading ? "–" : <AnimatedNumber value={stats.totalMembers}/>}
                />
            </FadeInItem>

            <FadeInItem index={2} className="flex flex-wrap items-center justify-between gap-3">
                <FilterChips
                    value={view}
                    onChange={setView}
                    loading={tenantsQ.isLoading}
                    options={[
                        {key: "tenants", label: "Tenants", count: tenants.length},
                        {key: "audit", label: "Audit Logs", count: logs.length},
                    ]}
                />
                {view === "tenants" && (
                    <FilterChips
                        value={statusFilter}
                        onChange={setStatusFilter}
                        options={[
                            {key: "all", label: "All"},
                            {key: "active", label: "Active"},
                            {key: "inactive", label: "Inactive"},
                        ]}
                    />
                )}
            </FadeInItem>

            {view === "tenants" ? (
                <div className="space-y-4">
                    <div className="sm:max-w-md">
                        <SearchBox
                            value={search}
                            onChange={setSearch}
                            placeholder="Search tenants by name or slug"
                        />
                    </div>

                    {tenantsQ.isLoading ? (
                        <div className="grid gap-4 md:grid-cols-2">
                            <Skeleton className="h-44 rounded-[22px]"/>
                            <Skeleton className="h-44 rounded-[22px]"/>
                        </div>
                    ) : filteredTenants.length === 0 ? (
                        <div className="rounded-[22px] border border-black/[0.06] bg-card p-10 text-center shadow-[0_1px_2px_rgb(0_0_0/0.04)] dark:border-white/10">
                            <p className="text-base font-medium text-muted-foreground">
                                {tenants.length === 0
                                    ? "No tenants yet. Create your first business workspace."
                                    : "No tenants match your filter."}
                            </p>
                            {tenants.length === 0 && (
                                <Button
                                    type="button"
                                    onClick={() => setCreateOpen(true)}
                                    className={cn(BLUE_BTN, "mt-4")}
                                >
                                    <Plus className="mr-1.5 h-5 w-5"/> Create Tenant
                                </Button>
                            )}
                        </div>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2">
                            {filteredTenants.map((tenant) => (
                                <div
                                    key={tenant.id}
                                    className="flex flex-col justify-between rounded-[22px] border border-black/[0.06] bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] dark:border-white/10"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex min-w-0 items-center gap-3">
                                            <TenantBrandAvatar name={tenant.name} logoUrl={tenant.logo_url}/>
                                            <div className="min-w-0">
                                                <h3 className="truncate text-lg font-bold">{tenant.name}</h3>
                                                <p className="truncate text-sm text-muted-foreground">/{tenant.slug}</p>
                                            </div>
                                        </div>
                                        <StatusBadge status={tenant.is_active ? "ACTIVE" : "INACTIVE"} type="user"/>
                                    </div>

                                    <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/10 px-3 py-1 font-medium text-blue-700 dark:text-blue-300">
                                            <Users className="h-3.5 w-3.5"/> {tenant.members_count} members
                                        </span>
                                        <span className={cn(
                                            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium",
                                            tenant.whatsapp_enabled
                                                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                                : "bg-muted text-muted-foreground"
                                        )}>
                                            <WhatsApp className="h-3.5 w-3.5"/>
                                            {tenant.whatsapp_enabled ? (tenant.whatsapp_phone || tenant.whatsapp_status) : "WhatsApp off"}
                                        </span>
                                    </div>

                                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-3.5 dark:border-white/[0.08]">
                                        <div className="flex items-center gap-4">
                                            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                                                <Switch
                                                    className="data-[state=checked]:bg-blue-600"
                                                    checked={tenant.is_active}
                                                    disabled={toggleMut.isPending}
                                                    onCheckedChange={(checked) =>
                                                        toggleMut.mutate({tenantId: tenant.id, patch: {is_active: checked}})
                                                    }
                                                />
                                                Active
                                            </label>
                                            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                                                <Switch
                                                    className="data-[state=checked]:bg-blue-600"
                                                    checked={tenant.whatsapp_enabled}
                                                    disabled={toggleMut.isPending}
                                                    onCheckedChange={(checked) =>
                                                        toggleMut.mutate({tenantId: tenant.id, patch: {whatsapp_enabled: checked}})
                                                    }
                                                />
                                                WhatsApp
                                            </label>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => { haptic("tap"); setMembersTenant(tenant); }}
                                            className="h-10 rounded-xl border-blue-200 px-3.5 font-semibold text-blue-700 hover:bg-blue-50 hover:text-blue-800 dark:border-blue-800 dark:text-blue-300 dark:hover:bg-blue-950/50"
                                        >
                                            Manage Members
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            ) : (
                <InsetList>
                    {logsQ.isLoading ? (
                        <div className="p-4"><Skeleton className="h-40 rounded-xl"/></div>
                    ) : logs.length === 0 ? (
                        <p className="py-12 text-center text-sm text-muted-foreground">No audit events recorded yet.</p>
                    ) : (
                        logs.map((log) => (
                            <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 text-sm">
                                <div className="min-w-0">
                                    <span className="font-semibold text-foreground">{log.action}</span>
                                    <span className="ml-2 text-muted-foreground">
                                        {log.resource_type}{log.resource_id ? ` · ${log.resource_id.slice(0, 8)}` : ""}
                                    </span>
                                </div>
                                <span className="text-xs tabular-nums text-muted-foreground">
                                    {log.created_at ? new Date(log.created_at).toLocaleString() : ""}
                                </span>
                            </div>
                        ))
                    )}
                </InsetList>
            )}

            <ResponsiveModal
                open={createOpen}
                onOpenChange={setCreateOpen}
                title="Create New Tenant"
                description="Provision a new independent business workspace and optionally assign its first admin."
                footer={
                    <Button
                        type="submit"
                        form="create-tenant-form"
                        disabled={createMut.isPending}
                        className={cn(BLUE_BTN, "w-full")}
                    >
                        {createMut.isPending ? "Creating..." : "Create Tenant"}
                    </Button>
                }
            >
                <form
                    id="create-tenant-form"
                    className="space-y-4 py-2"
                    onSubmit={(e) => {
                        e.preventDefault();
                        createMut.mutate();
                    }}
                >
                    <div className="space-y-1.5">
                        <Label className="text-sm font-semibold">Business Name</Label>
                        <Input
                            className={INPUT_CLS}
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            required
                            placeholder="e.g. Laxmi Snacks"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-sm font-semibold">Slug (optional)</Label>
                        <Input
                            className={INPUT_CLS}
                            value={newSlug}
                            onChange={(e) => setNewSlug(e.target.value)}
                            placeholder="laxmi-snacks"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-sm font-semibold">Business Logo (optional)</Label>
                        <div className="flex items-center gap-3 rounded-xl border border-black/[0.06] bg-muted/40 p-3 dark:border-white/10">
                            <TenantBrandAvatar
                                name={newName || "Default Logo"}
                                logoUrl={newLogo ? URL.createObjectURL(newLogo) : "/jalaram-bapa-image.png"}
                                size="lg"
                            />
                            <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <label className="inline-flex cursor-pointer items-center rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300">
                                        {newLogo ? "Change Logo" : "Upload Logo"}
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="sr-only"
                                            onChange={(e) => {
                                                const f = e.target.files?.[0];
                                                if (f) setNewLogo(f);
                                            }}
                                        />
                                    </label>
                                    {newLogo && (
                                        <button
                                            type="button"
                                            onClick={() => setNewLogo(null)}
                                            className="text-xs font-semibold text-muted-foreground hover:text-foreground"
                                        >
                                            Use default
                                        </button>
                                    )}
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    {newLogo ? newLogo.name : "Uses Jalaram Bapa logo by default if left empty."}
                                </p>
                            </div>
                        </div>
                    </div>
                    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-black/[0.06] bg-muted/40 px-4 py-3 text-sm font-semibold dark:border-white/10">
                        <span>Enable WhatsApp integration</span>
                        <Switch className="data-[state=checked]:bg-blue-600" checked={newWa} onCheckedChange={setNewWa}/>
                    </label>
                    <div className="space-y-3 border-t pt-3">
                        <p className="text-sm font-semibold text-muted-foreground">
                            Initial Admin (optional — attaches existing user by phone or creates a new one)
                        </p>
                        <div className="space-y-1.5">
                            <Label className="text-sm font-semibold">Admin Phone Number</Label>
                            <Input
                                className={INPUT_CLS}
                                value={adminPhone}
                                onChange={(e) => setAdminPhone(e.target.value)}
                                placeholder="10-digit mobile"
                            />
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label className="text-sm font-semibold">Name (if new user)</Label>
                                <Input className={INPUT_CLS} value={adminName} onChange={(e) => setAdminName(e.target.value)}/>
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-sm font-semibold">Password (if new user)</Label>
                                <Input
                                    className={INPUT_CLS}
                                    type="password"
                                    value={adminPassword}
                                    onChange={(e) => setAdminPassword(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>
                </form>
            </ResponsiveModal>

            <ResponsiveModal
                open={!!membersTenant}
                onOpenChange={(o) => !o && setMembersTenant(null)}
                title={`Members — ${membersTenant?.name || ""}`}
                description="Assign users to this workspace and manage their per-tenant role."
            >
                <div className="space-y-5 py-2">
                    <div className="max-h-64 space-y-2 overflow-y-auto">
                        {membersQ.isLoading ? (
                            <Skeleton className="h-20 rounded-xl"/>
                        ) : members.length === 0 ? (
                            <p className="rounded-xl border border-dashed py-6 text-center text-sm text-muted-foreground">
                                No members assigned yet.
                            </p>
                        ) : (
                            members.map((m) => {
                                const isMemberActive = Boolean(m.is_active && m.user_is_active !== false);
                                const statusLabel = m.user_is_active === false ? "Globally inactive" : m.is_active ? "Active" : "Inactive";
                                return (
                                <div key={m.membership_id} className="flex items-center justify-between gap-2 rounded-xl border border-black/[0.06] bg-muted/30 p-3 text-sm dark:border-white/10">
                                    <div className="min-w-0">
                                        <p className="truncate font-semibold">{m.name}</p>
                                        <p className="text-xs text-muted-foreground">{m.phone_number} · {statusLabel}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Select
                                            value={m.role}
                                            onValueChange={(val) => updateMemberMut.mutate({userId: m.user_id, patch: {role: val}})}
                                        >
                                            <SelectTrigger className="h-9 w-24 rounded-xl text-xs font-semibold">
                                                <SelectValue/>
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="admin">Admin</SelectItem>
                                                <SelectItem value="user">User</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        {isMemberActive ? (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="h-9 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
                                                onClick={() => removeMemberMut.mutate(m.user_id)}
                                            >
                                                Remove
                                            </Button>
                                        ) : (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="h-9 rounded-xl text-xs font-semibold text-blue-600 hover:bg-blue-50"
                                                onClick={() => updateMemberMut.mutate({userId: m.user_id, patch: {is_active: true}})}
                                            >
                                                {m.user_is_active === false ? "Activate" : "Restore"}
                                            </Button>
                                        )}
                                    </div>
                                </div>
                                );
                            })
                        )}
                    </div>

                    <form
                        className="space-y-3 border-t pt-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            addMemberMut.mutate();
                        }}
                    >
                        <p className="text-sm font-bold">Add or Assign User</p>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <Input
                                className={INPUT_CLS}
                                value={memberPhone}
                                onChange={(e) => setMemberPhone(e.target.value)}
                                placeholder="Phone number"
                                required
                            />
                            <Select value={memberRole} onValueChange={setMemberRole}>
                                <SelectTrigger className="h-12 rounded-xl border-2 text-base"><SelectValue/></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="admin">Admin</SelectItem>
                                    <SelectItem value="user">User</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <Input
                                className={INPUT_CLS}
                                value={memberName}
                                onChange={(e) => setMemberName(e.target.value)}
                                placeholder="Name (only if new user)"
                            />
                            <Input
                                className={INPUT_CLS}
                                type="password"
                                value={memberPassword}
                                onChange={(e) => setMemberPassword(e.target.value)}
                                placeholder="Password (only if new user)"
                            />
                        </div>
                        <Button type="submit" disabled={addMemberMut.isPending} className={cn(BLUE_BTN, "w-full")}>
                            {addMemberMut.isPending ? "Saving..." : "Assign Member"}
                        </Button>
                    </form>
                </div>
            </ResponsiveModal>
        </div>
    );
}
