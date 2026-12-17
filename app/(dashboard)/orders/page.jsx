'use client'

import {Suspense, useMemo, useState} from "react";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {PackageOpen, Plus, UserPlus, Users} from "@/components/icons";
import {Button} from "@/components/ui/button";
import {Skeleton} from "@/components/ui/skeleton";
import SearchBox from "@/components/shared/SearchBox";
import FilterChips from "@/components/shared/FilterChips";
import OrderCard from "@/components/orders/OrderCard";
import CustomerCard from "@/components/customers/CustomerCard";
import CustomerSheet from "@/components/customers/CustomerSheet";
import {useOrderQuickActions} from "@/components/orders/useOrderQuickActions";
import {useCustomers, useOrders} from "@/hooks/useOrders";
import {useT} from "@/lib/i18n";
import {cn} from "@/lib/utils";
import {normStatus} from "@/lib/format";
import {formatRupees} from "@/lib/stock";
import {NEW_ORDER_HREF} from "@/lib/nav";
import Link from "next/link";
import {AnimatePresence, FadeInItem, motion} from "@/components/motion";
import {haptic} from "@/lib/haptics";

function ListSkeleton() {
    return (
        <div className="grid gap-3 @3xl:grid-cols-2">
            {Array.from({length: 6}).map((_, i) => (
                <div key={i} className="space-y-2 rounded-2xl border bg-card p-4">
                    <div className="flex justify-between"><Skeleton className="h-6 w-1/2"/><Skeleton className="h-6 w-16"/></div>
                    <Skeleton className="h-4 w-2/3"/>
                    <Skeleton className="h-7 w-40 rounded-full"/>
                </div>
            ))}
        </div>
    );
}

function Empty({icon: Icon, title, hint, action}) {
    return (
        <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed p-10 text-center">
            <Icon className="h-14 w-14 text-blue-400"/>
            <h2 className="text-xl font-bold">{title}</h2>
            {hint && <p className="text-lg text-muted-foreground">{hint}</p>}
            {action}
        </div>
    );
}

function OrdersTab() {
    const t = useT();
    const params = useSearchParams();
    const {data, isLoading, isError, refetch} = useOrders();
    const orders = useMemo(() => data?.data ?? [], [data]);
    const [search, setSearch] = useState("");
    // Home tiles open this list already filtered (?filter=deliver | due).
    const [filter, setFilter] = useState(() => (["deliver", "due"].includes(params.get("filter")) ? params.get("filter") : "all"));
    const qa = useOrderQuickActions();

    const isToDeliver = (o) => ["PENDING", "PARTIAL"].includes(normStatus(o.order_status));
    const isDue = (o) => normStatus(o.order_status) !== "CANCELLED" && Number(o.balance_due) > 0;

    const counts = useMemo(() => ({
        all: orders.length,
        deliver: orders.filter(isToDeliver).length,
        due: orders.filter(isDue).length,
    }), [orders]);
    const dueTotal = useMemo(() => orders.filter(isDue).reduce((s, o) => s + Number(o.balance_due || 0), 0), [orders]);

    const visible = useMemo(() => {
        const q = search.trim().toLowerCase();
        return orders.filter((o) =>
            (filter === "all" || (filter === "deliver" ? isToDeliver(o) : isDue(o))) &&
            (!q || o.customer_name.toLowerCase().includes(q) || o.order_number.toLowerCase().includes(q) ||
                String(o.customer_phone_number || "").includes(q))
        );
    }, [orders, filter, search]);

    return (
        <div className="space-y-3">
            <SearchBox value={search} onChange={setSearch} placeholder={t("orders.search")}/>
            <FilterChips
                value={filter}
                onChange={setFilter}
                loading={isLoading}
                options={[
                    {key: "all", label: t("orders.filter.all"), count: counts.all},
                    {key: "deliver", label: t("orders.filter.toDeliver"), count: counts.deliver, tone: "orange"},
                    {key: "due", label: t("orders.filter.due"), count: counts.due, tone: "red"},
                ]}
            />
            {filter === "due" && dueTotal > 0 && (
                <div className="animate-pop-in flex items-center justify-between rounded-2xl bg-red-50 px-4 py-3 dark:bg-red-500/10">
                    <span className="text-base font-semibold text-red-700 dark:text-red-300">{t("customers.totalDue")}</span>
                    <span className="text-xl font-bold tabular-nums text-red-700 dark:text-red-300">{formatRupees(dueTotal)}</span>
                </div>
            )}

            {isError ? (
                <div className="flex flex-col items-center gap-4 rounded-2xl border p-10 text-center">
                    <p className="text-lg font-bold text-red-600">{t("orders.loadError")}</p>
                    <Button onClick={() => refetch()} variant="outline" className="h-12 rounded-xl px-8 text-base">{t("common.retry")}</Button>
                </div>
            ) : isLoading ? <ListSkeleton/> : orders.length === 0 ? (
                <Empty icon={PackageOpen} title={t("orders.empty")} hint={t("orders.emptyHint")}
                       action={
                           <Link href={NEW_ORDER_HREF} className="mt-2 inline-flex h-14 items-center gap-2 rounded-xl bg-blue-600 px-8 text-lg font-bold text-white hover:bg-blue-700">
                               <Plus className="h-6 w-6"/> {t("nav.newOrder")}
                           </Link>
                       }/>
            ) : visible.length === 0 ? (
                <p className="py-16 text-center text-lg font-semibold text-muted-foreground">{t("orders.noMatch")}</p>
            ) : (
                <div className="grid gap-3 @3xl:grid-cols-2">
                    {visible.map((o, i) => (
                        <FadeInItem key={`${filter}-${o.id}`} index={i}>
                            <OrderCard order={o} onDeliver={qa.deliver} onReceive={qa.receive}/>
                        </FadeInItem>
                    ))}
                </div>
            )}
            {qa.dialogs}
        </div>
    );
}

function CustomersTab() {
    const t = useT();
    const router = useRouter();
    const params = useSearchParams();
    const {data: customers = [], isLoading, isError, refetch} = useCustomers();
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState(() => (params.get("filter") === "due" ? "due" : "all"));
    const [addOpen, setAddOpen] = useState(false);

    const dueCustomers = useMemo(() => customers.filter((c) => Number(c.balance_due) > 0), [customers]);
    const dueTotal = useMemo(() => dueCustomers.reduce((s, c) => s + Number(c.balance_due || 0), 0), [dueCustomers]);

    const visible = useMemo(() => {
        const q = search.trim().toLowerCase();
        const base = filter === "due"
            ? [...dueCustomers].sort((a, b) => b.balance_due - a.balance_due)
            : customers;
        return base.filter((c) => !q || c.name.toLowerCase().includes(q) || String(c.phone_number).includes(q) ||
            String(c.city || "").toLowerCase().includes(q));
    }, [customers, dueCustomers, filter, search]);

    return (
        <div className="space-y-3">
            <div className="flex gap-2">
                <div className="min-w-0 flex-1">
                    <SearchBox value={search} onChange={setSearch} placeholder={t("customers.search")}/>
                </div>
                <Button
                    onClick={() => setAddOpen(true)}
                    aria-label={t("customers.add")}
                    className="h-14 shrink-0 rounded-2xl bg-blue-600 px-4 text-base font-bold text-white hover:bg-blue-700"
                >
                    <UserPlus className="h-6 w-6"/>
                    <span className="hidden sm:inline">{t("customers.add")}</span>
                </Button>
            </div>
            <FilterChips
                value={filter}
                onChange={setFilter}
                loading={isLoading}
                options={[
                    {key: "all", label: t("customers.filter.all"), count: customers.length},
                    {key: "due", label: t("customers.filter.due"), count: dueCustomers.length, tone: "red"},
                ]}
            />
            {dueTotal > 0 && (
                <button
                    type="button"
                    onClick={() => setFilter("due")}
                    className="flex w-full items-center justify-between rounded-2xl bg-red-50 px-4 py-3 text-left dark:bg-red-500/10"
                >
                    <span className="text-base font-semibold text-red-700 dark:text-red-300">{t("customers.totalDue")}</span>
                    <span className="text-xl font-bold tabular-nums text-red-700 dark:text-red-300">{formatRupees(dueTotal)}</span>
                </button>
            )}

            {isError ? (
                <div className="flex flex-col items-center gap-4 rounded-2xl border p-10 text-center">
                    <p className="text-lg font-bold text-red-600">{t("customers.loadError")}</p>
                    <Button onClick={() => refetch()} variant="outline" className="h-12 rounded-xl px-8 text-base">{t("common.retry")}</Button>
                </div>
            ) : isLoading ? <ListSkeleton/> : customers.length === 0 ? (
                <Empty icon={Users} title={t("customers.empty")}
                       action={<Button onClick={() => setAddOpen(true)} className="mt-2 h-14 rounded-xl bg-blue-600 px-8 text-lg font-bold text-white hover:bg-blue-700">
                           <UserPlus className="h-6 w-6"/> {t("customers.add")}
                       </Button>}/>
            ) : visible.length === 0 ? (
                <p className="py-16 text-center text-lg font-semibold text-muted-foreground">{t("customers.noMatch")}</p>
            ) : (
                <div className="grid gap-3 @3xl:grid-cols-2">
                    {visible.map((c, i) => (
                        <FadeInItem key={`${filter}-${c.id}`} index={i}>
                            <CustomerCard customer={c}/>
                        </FadeInItem>
                    ))}
                </div>
            )}

            <CustomerSheet
                open={addOpen}
                onOpenChange={setAddOpen}
                customer={null}
                onSaved={(c) => c?.id && router.push(`/customers/${c.id}`)}
            />
        </div>
    );
}

function OrdersHub() {
    const t = useT();
    const router = useRouter();
    const pathname = usePathname();
    const params = useSearchParams();
    const tab = params.get("tab") === "customers" ? "customers" : "orders";

    const setTab = (next) => {
        router.replace(next === "customers" ? `${pathname}?tab=customers` : pathname, {scroll: false});
    };

    return (
        <div className="space-y-4 lg:space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-bold leading-tight sm:text-3xl lg:text-4xl">{t("orders.title")}</h1>
                <Link
                    href={NEW_ORDER_HREF}
                    className="hidden h-12 items-center gap-2 rounded-xl bg-blue-600 px-5 text-base font-bold text-white shadow-sm transition-colors hover:bg-blue-700 lg:inline-flex"
                >
                    <Plus className="h-5 w-5"/> {t("nav.newOrder")}
                </Link>
            </div>

            {/* Orders | Customers */}
            <div role="tablist" className="glass grid grid-cols-2 gap-1 rounded-2xl p-1 sm:max-w-md">
                {[
                    {key: "orders", label: t("orders.tab.orders")},
                    {key: "customers", label: t("orders.tab.customers")},
                ].map((x) => (
                    <button
                        key={x.key}
                        role="tab"
                        type="button"
                        aria-selected={tab === x.key}
                        onClick={() => { if (tab !== x.key) haptic("select"); setTab(x.key); }}
                        className={cn(
                            "relative h-12 rounded-xl text-lg font-bold transition-colors duration-200",
                            tab === x.key ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                        )}
                    >
                        {tab === x.key && (
                            <motion.span
                                layoutId="orders-hub-tab"
                                className="glass-lens absolute inset-0 rounded-xl"
                                transition={{type: "spring", stiffness: 420, damping: 28}}
                            />
                        )}
                        <span className="relative">{x.label}</span>
                    </button>
                ))}
            </div>

            <AnimatePresence mode="wait" initial={false}>
                <motion.div
                    key={tab}
                    initial={{opacity: 0, x: tab === "customers" ? 24 : -24}}
                    animate={{opacity: 1, x: 0}}
                    exit={{opacity: 0, x: tab === "customers" ? -24 : 24}}
                    transition={{duration: 0.2, ease: [0.2, 0.8, 0.2, 1]}}
                >
                    {tab === "orders" ? <OrdersTab/> : <CustomersTab/>}
                </motion.div>
            </AnimatePresence>
        </div>
    );
}

export default function OrdersPage() {
    return (
        <Suspense fallback={<ListSkeleton/>}>
            <OrdersHub/>
        </Suspense>
    );
}
