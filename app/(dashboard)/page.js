'use client'

import {useRouter} from "next/navigation";
import {useMemo, useState, useEffect} from "react";
import {useQuery} from "@tanstack/react-query";
import {AlertTriangle, BookOpen, CheckCircle2, CircleX, IndianRupee, Package} from "@/components/icons";
import CatalogueSheet from "@/components/catalogue/CatalogueSheet";
import DashboardOrdersSection from "@/components/orders/DashboardOrdersSection";
import {useWhatsAppStatus} from "@/hooks/useWhatsApp";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {Skeleton} from "@/components/ui/skeleton";
import dynamic from "next/dynamic";
import {AnimatedNumber, FadeInItem} from "@/components/motion";
import {InsetList, KpiCard, ListRow} from "@/components/premium";
import {useCustomers, useOrders} from "@/hooks/useOrders";
import {useInventoryItems} from "@/hooks/useInventoryItems";
import {useAuth} from "@/lib/auth-context";
import {useLanguage, useT} from "@/lib/i18n";
import {normStatus} from "@/lib/format";
import {getProfitOrders} from "@/lib/profit";
import {formatRupees, stockStatus} from "@/lib/stock";

// The chart library is large: load it after the numbers are on screen.
const OrderStatusChart = dynamic(() => import("@/components/charts/OrderStatusChart"), {
    ssr: false,
    loading: () => <Skeleton className="mx-auto h-[168px] w-[168px] rounded-full"/>,
});
const MonthlySalesChart = dynamic(() => import("@/components/charts/MonthlySalesChart"), {
    ssr: false,
    loading: () => <Skeleton className="h-[180px] rounded-2xl"/>,
});

const LOCALES = {en: "en-IN", gu: "gu-IN", hi: "hi-IN"};
const MONTHS = 12;

function greetingKey(hour) {
    if (hour < 12) return "home.goodMorning";
    if (hour < 17) return "home.goodAfternoon";
    return "home.goodEvening";
}

function Card({title, aside, children, className}) {
    return (
        <section className={`@container rounded-[22px] border border-black/[0.06] bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:p-5 dark:border-white/10 ${className || ""}`}>
            <div className="mb-3 flex items-baseline justify-between gap-3">
                <h2 className="text-[17px] font-semibold">{title}</h2>
                {aside}
            </div>
            {children}
        </section>
    );
}

export default function Home() {
    const t = useT();
    const router = useRouter();
    const {user, activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    const isAdmin = (activeTenant?.role || user?.role) === "admin";
    useEffect(() => {
        if (user && !tenantId && user.is_super_admin) {
            router.replace("/super-admin");
        }
    }, [user, tenantId, router]);
    const [catalogueOpen, setCatalogueOpen] = useState(false);
    const [chartMetric, setChartMetric] = useState("sales");
    // Wakes the shop WhatsApp service (Render free plan sleeps when idle) as soon as the
    // app opens, so it is ready by the time a bill or catalogue is sent.
    useWhatsAppStatus();
    const {lang} = useLanguage();
    const locale = LOCALES[lang] || "en-IN";

    const orders = useOrders();
    const customers = useCustomers();
    const products = useInventoryItems();
    const profitOrdersQ = useQuery({
        queryKey: [tenantId, "home-profit-orders"],
        queryFn: () => getProfitOrders(),
        enabled: !!tenantId && isAdmin && chartMetric === "profit",
    });
    const list = useMemo(() => orders.data?.data ?? [], [orders.data]);
    const loading = orders.isLoading;

    // Same numbers he used to see on the old dashboard, worked out on the phone.
    const kpi = useMemo(() => {
        const by = (s) => list.filter((o) => normStatus(o.order_status) === s);
        const delivered = by("FULFILLED");
        return {
            pending: list.filter((o) => ["PENDING", "PARTIAL"].includes(normStatus(o.order_status))).length,
            delivered: delivered.length,
            cancelled: by("CANCELLED").length,
            revenue: delivered.reduce((s, o) => s + Number(o.total_amount || 0), 0),
        };
    }, [list]);

    const months = useMemo(() => {
        const now = new Date();
        const out = [];
        for (let i = MONTHS - 1; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            out.push({y: d.getFullYear(), m: d.getMonth(), label: d.toLocaleDateString(locale, {month: "short"}), value: 0, current: i === 0});
        }
        for (const o of list) {
            if (normStatus(o.order_status) !== "FULFILLED") continue;
            const d = new Date(o.created_at);
            const slot = out.find((x) => x.y === d.getFullYear() && x.m === d.getMonth());
            if (slot) slot.value += Number(o.total_amount || 0);
        }
        return out;
    }, [list, locale]);

    const profitMonths = useMemo(() => {
        const now = new Date();
        const out = [];
        for (let i = MONTHS - 1; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            out.push({y: d.getFullYear(), m: d.getMonth(), label: d.toLocaleDateString(locale, {month: "short"}), value: 0, current: i === 0});
        }
        for (const o of profitOrdersQ.data?.orders ?? []) {
            const [y, m] = String(o.order_date || "").split("-").map(Number);
            const slot = out.find((x) => x.y === y && x.m === m - 1);
            if (slot) slot.value += Number(o.profit || 0);
        }
        return out;
    }, [profitOrdersQ.data, locale]);

    const activeMonths = chartMetric === "profit" && isAdmin ? profitMonths : months;
    const chartTotal = activeMonths.reduce((s, m) => s + m.value, 0);
    const chartLoading = chartMetric === "profit" && isAdmin ? profitOrdersQ.isLoading : loading;

    const due = useMemo(() => {
        const owing = (customers.data ?? []).filter((c) => Number(c.balance_due) > 0);
        return {total: owing.reduce((s, c) => s + Number(c.balance_due), 0), count: owing.length};
    }, [customers.data]);

    const stock = useMemo(() => {
        const items = products.data?.data ?? [];
        const low = items.filter((p) => stockStatus(p.stock_kg, p.min_stock_kg) === "LOW_STOCK").length;
        const out = items.filter((p) => stockStatus(p.stock_kg, p.min_stock_kg) === "OUT_OF_STOCK").length;
        return {count: low + out, filter: low ? "LOW_STOCK" : out ? "OUT_OF_STOCK" : "all"};
    }, [products.data]);

    const now = new Date();
    const today = now.toLocaleDateString(locale, {weekday: "long", day: "numeric", month: "long"});
    const pendingList = list.filter((o) => ["PENDING", "PARTIAL"].includes(normStatus(o.order_status)));
    const recentList = list.slice(0, 5);
    const num = (v) => (loading ? "–" : <AnimatedNumber value={v}/>);

    if (!tenantId) {
        return null;
    }

    return (
        <div className="mx-auto max-w-6xl space-y-6">
            <FadeInItem className="pt-1">
                <p className="text-[15px] font-medium text-muted-foreground">{today}</p>
                <h1 className="truncate text-[32px] font-semibold leading-tight tracking-tight lg:text-[40px]">{t(greetingKey(now.getHours()))}</h1>
            </FadeInItem>

            {/* KPI cards */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 @4xl:grid-cols-[1.6fr_1fr_1fr_1fr]">
                <FadeInItem index={1} className="col-span-3 @4xl:col-span-1">
                    <KpiCard href="/orders" icon={IndianRupee} tone="blue" label={t("home.kpi.revenue")}
                             value={loading ? "–" : <AnimatedNumber value={kpi.revenue} format={formatRupees}/>}
                             caption={t("home.kpi.revenueSub")} className="h-full"/>
                </FadeInItem>
                <FadeInItem index={2}>
                    <KpiCard href="/orders?filter=deliver" icon={Package} tone="amber" label={t("home.kpi.pending")} value={num(kpi.pending)} className="h-full"/>
                </FadeInItem>
                <FadeInItem index={3}>
                    <KpiCard href="/orders" icon={CheckCircle2} tone="green" label={t("home.kpi.delivered")} value={num(kpi.delivered)} className="h-full"/>
                </FadeInItem>
                <FadeInItem index={4}>
                    <KpiCard href="/orders" icon={CircleX} tone="red" label={t("home.kpi.cancelled")} value={num(kpi.cancelled)} className="h-full"/>
                </FadeInItem>
            </div>

            {/* Things to act on */}
            <FadeInItem index={5}>
                <InsetList>
                    <ListRow
                        href="/orders?tab=customers&filter=due"
                        leading={<span className="flex h-9 w-9 items-center justify-center icon-chip rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400"><IndianRupee className="icon-wiggle h-[18px] w-[18px]"/></span>}
                        title={t("home.toCollect")}
                        subtitle={t("home.tile.dueSub", {count: due.count})}
                        value={customers.isLoading ? "–" : <AnimatedNumber value={due.total} format={formatRupees}/>}
                        valueClassName={due.total > 0 ? "text-rose-600 dark:text-rose-400" : ""}
                    />
                    <ListRow
                        href={`/products?filter=${stock.filter}`}
                        leading={<span className="flex h-9 w-9 items-center justify-center icon-chip rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400"><AlertTriangle className="icon-wiggle h-[18px] w-[18px]"/></span>}
                        title={t("home.tile.stock")}
                        subtitle={t("home.tile.stockSub")}
                        value={products.isLoading ? "–" : <AnimatedNumber value={stock.count}/>}
                    />
                    <ListRow
                        onClick={() => setCatalogueOpen(true)}
                        leading={<span className="flex h-9 w-9 items-center justify-center icon-chip rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"><BookOpen className="icon-wiggle h-[18px] w-[18px]"/></span>}
                        title={t("catalogue.title")}
                        subtitle={t("catalogue.homeSub")}
                    />
                </InsetList>
                <CatalogueSheet open={catalogueOpen} onOpenChange={setCatalogueOpen}/>
            </FadeInItem>

            {/* Charts */}
            <div className="grid gap-3 @4xl:grid-cols-2">
                <FadeInItem index={6}>
                    <Card title={t("home.statusChart")} className="h-full">
                        {loading ? <Skeleton className="mx-auto h-[168px] w-[168px] rounded-full"/> : (
                            <OrderStatusChart
                                totalLabel={t("home.totalOrders")}
                                slices={[
                                    {key: "p", label: t("home.kpi.pending"), value: kpi.pending, color: "#f59e0b"},
                                    {key: "d", label: t("home.kpi.delivered"), value: kpi.delivered, color: "#10b981"},
                                    {key: "c", label: t("home.kpi.cancelled"), value: kpi.cancelled, color: "#f43f5e"},
                                ]}
                            />
                        )}
                    </Card>
                </FadeInItem>
                <FadeInItem index={7}>
                    <Card
                        title={chartMetric === "profit" ? t("home.profitChart") : t("home.salesChart")}
                        aside={
                            <div className="flex items-center gap-2">
                                <span className="text-[15px] font-semibold tabular-nums">{formatRupees(chartTotal)}</span>
                                {isAdmin && (
                                    <Select value={chartMetric} onValueChange={setChartMetric}>
                                        <SelectTrigger className="h-8 w-auto gap-1.5 rounded-lg px-2.5 text-xs font-semibold">
                                            <SelectValue/>
                                        </SelectTrigger>
                                        <SelectContent align="end">
                                            <SelectItem value="sales">{t("sales.title")}</SelectItem>
                                            <SelectItem value="profit">{t("profit.title")}</SelectItem>
                                        </SelectContent>
                                    </Select>
                                )}
                            </div>
                        }
                        className="h-full"
                    >
                        {chartLoading ? <Skeleton className="h-[180px] rounded-2xl"/> : (
                            <MonthlySalesChart
                                points={activeMonths}
                                emptyText={chartMetric === "profit" ? t("home.noProfit") : t("home.noSales")}
                            />
                        )}
                    </Card>
                </FadeInItem>
            </div>

            {/* Waiting for delivery */}
            {pendingList.length > 0 && (
                <DashboardOrdersSection
                    title={t("home.deliverList")}
                    href="/orders?filter=deliver"
                    items={pendingList.slice(0, 6)}
                    loading={loading}
                    isError={orders.isError}
                    lang={lang}
                    index={8}
                />
            )}

            {/* Latest 5 created orders */}
            <DashboardOrdersSection
                title={t("home.recent")}
                href="/orders"
                items={recentList}
                loading={loading}
                isError={orders.isError}
                lang={lang}
                index={9}
            />
        </div>
    );
}
