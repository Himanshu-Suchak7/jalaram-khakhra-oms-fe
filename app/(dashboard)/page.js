'use client'

import {useMemo, useState} from "react";
import Link from "next/link";
import {AlertTriangle, BookOpen, CheckCircle2, CircleX, IndianRupee, Package} from "@/components/icons";
import CatalogueSheet from "@/components/catalogue/CatalogueSheet";
import {useWhatsAppStatus} from "@/hooks/useWhatsApp";
import {Skeleton} from "@/components/ui/skeleton";
import dynamic from "next/dynamic";
import {AnimatedNumber, FadeInItem} from "@/components/motion";
import {Dot, InsetList, KpiCard, ListRow, SectionLabel} from "@/components/premium";
import {useCustomers, useOrders} from "@/hooks/useOrders";
import {useInventoryItems} from "@/hooks/useInventoryItems";
import {useLanguage, useT} from "@/lib/i18n";
import {formatDate, normStatus} from "@/lib/format";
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

function orderTone(o) {
    const os = normStatus(o.order_status);
    if (os === "CANCELLED") return "gray";
    if (os === "PENDING" || os === "PARTIAL") return "amber";
    return Number(o.balance_due) > 0 ? "red" : "green";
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
    const [catalogueOpen, setCatalogueOpen] = useState(false);
    // Wakes the shop WhatsApp service (Render free plan sleeps when idle) as soon as the
    // app opens, so it is ready by the time a bill or catalogue is sent.
    useWhatsAppStatus();
    const {lang} = useLanguage();
    const locale = LOCALES[lang] || "en-IN";

    const orders = useOrders();
    const customers = useCustomers();
    const products = useInventoryItems();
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
    const sixMonthTotal = months.reduce((s, m) => s + m.value, 0);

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
    const rows = pendingList.length ? pendingList.slice(0, 6) : list.slice(0, 5);
    const statusWord = (o) => {
        const os = normStatus(o.order_status);
        return os === "FULFILLED" ? t(`status.payment.${normStatus(o.payment_status)}`) : t(`status.order.${os}`);
    };
    const num = (v) => (loading ? "–" : <AnimatedNumber value={v}/>);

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
                        title={t("home.salesChart")}
                        aside={<span className="text-[15px] font-semibold tabular-nums">{formatRupees(sixMonthTotal)}</span>}
                        className="h-full"
                    >
                        {loading ? <Skeleton className="h-[180px] rounded-2xl"/> : <MonthlySalesChart points={months} emptyText={t("home.noSales")}/>}
                    </Card>
                </FadeInItem>
            </div>

            {/* Orders */}
            <FadeInItem index={8}>
                <SectionLabel action={
                    <Link href={pendingList.length ? "/orders?filter=deliver" : "/orders"} className="text-[15px] font-medium text-blue-600 dark:text-blue-400">
                        {t("home.seeAll")}
                    </Link>
                }>
                    {pendingList.length ? t("home.deliverList") : t("home.recent")}
                </SectionLabel>
                {orders.isError ? (
                    <InsetList><p className="px-4 py-6 text-center text-[15px] text-red-600">{t("home.loadError")}</p></InsetList>
                ) : loading ? (
                    <Skeleton className="h-56 rounded-[22px]"/>
                ) : rows.length === 0 ? (
                    <InsetList><p className="px-4 py-6 text-center text-[15px] text-muted-foreground">{t("orders.empty")}</p></InsetList>
                ) : (
                    <InsetList>
                        {rows.map((o) => (
                            <ListRow
                                key={o.id}
                                href={`/orders/${o.id}`}
                                title={o.customer_name}
                                subtitle={
                                    <span className="flex items-center gap-1.5">
                                        <Dot tone={orderTone(o)}/>
                                        <span className="truncate">{statusWord(o)} · {formatDate(o.created_at, lang)}</span>
                                    </span>
                                }
                                value={formatRupees(o.total_amount)}
                                valueCaption={Number(o.balance_due) > 0 && normStatus(o.order_status) !== "CANCELLED"
                                    ? t("orders.due", {amount: formatRupees(o.balance_due)}) : null}
                            />
                        ))}
                    </InsetList>
                )}
            </FadeInItem>
        </div>
    );
}
