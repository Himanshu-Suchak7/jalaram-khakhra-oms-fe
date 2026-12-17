'use client'

import {useMemo, useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {Button} from "@/components/ui/button";
import {Skeleton} from "@/components/ui/skeleton";
import {AnimatedNumber, FadeInItem} from "@/components/motion";
import {Dot, HeroCard, InsetList, ListRow, SectionLabel} from "@/components/premium";
import PeriodFilter, {getPeriodDates, monthStartIstIso, todayIstIso} from "@/components/shared/PeriodFilter";
import {useAuth} from "@/lib/auth-context";
import {useLanguage, useT} from "@/lib/i18n";
import {formatDate, normStatus} from "@/lib/format";
import {formatKg, formatRupees} from "@/lib/stock";
import {getProfitOrders, getProfitProducts, getProfitSummary} from "@/lib/profit";

const PERIOD_FIELDS = {
    today: {profit: "today_profit", fulfilled: "fulfilled_orders_today", realized: "realized_orders_today"},
    month: {profit: "month_profit", fulfilled: "fulfilled_orders_month", realized: "realized_orders_month"},
    all: {profit: "total_profit", fulfilled: "fulfilled_orders_total", realized: "realized_orders_total"},
    custom: {profit: "range_profit", fulfilled: "fulfilled_orders_range", realized: "realized_orders_range"},
};
const PREVIEW = 6;

const PAY_TONE = {PAID: "green", PARTIAL: "amber", UNPAID: "red"};

function MoreButton({total, open, onToggle}) {
    const t = useT();
    if (total <= PREVIEW) return null;
    return (
        <Button type="button" variant="ghost" onClick={onToggle}
                className="h-12 w-full rounded-none text-[15px] font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400">
            {open ? t("profit.showLess") : t("profit.showAll", {count: total})}
        </Button>
    );
}

export default function ProfitPage() {
    const t = useT();
    const {lang} = useLanguage();
    const {user, activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    const isAdmin = (activeTenant?.role || user?.role) === "admin";
    const [period, setPeriod] = useState("month");
    const [fromDate, setFromDate] = useState(monthStartIstIso);
    const [toDate, setToDate] = useState(todayIstIso);
    const [allProducts, setAllProducts] = useState(false);
    const [allOrders, setAllOrders] = useState(false);

    const dateParams = useMemo(() => getPeriodDates(period, fromDate, toDate), [period, fromDate, toDate]);
    const summaryParams = period === "custom" ? dateParams : {};

    const summaryQ = useQuery({
        queryKey: [tenantId, "profit-summary", summaryParams],
        queryFn: () => getProfitSummary(summaryParams),
        enabled: !!tenantId && isAdmin,
    });
    const productsQ = useQuery({
        queryKey: [tenantId, "profit-products", dateParams],
        queryFn: () => getProfitProducts(dateParams),
        enabled: !!tenantId && isAdmin,
    });
    const ordersQ = useQuery({
        queryKey: [tenantId, "profit-orders", dateParams],
        queryFn: () => getProfitOrders(dateParams),
        enabled: !!tenantId && isAdmin,
    });

    const summary = summaryQ.data;
    const products = useMemo(() => productsQ.data?.items ?? [], [productsQ.data]);
    const orders = useMemo(() => ordersQ.data?.orders ?? [], [ordersQ.data]);
    const ordersByProfit = useMemo(() => [...orders].sort((a, b) => (b.profit || 0) - (a.profit || 0)), [orders]);

    if (!isAdmin) {
        return <p className="py-20 text-center text-lg font-semibold text-muted-foreground">{t("profit.adminOnly")}</p>;
    }
    if (summaryQ.isError || productsQ.isError || ordersQ.isError) {
        return <p className="py-20 text-center text-lg font-semibold text-red-600">{t("profit.loadError")}</p>;
    }

    const keys = PERIOD_FIELDS[period];
    const earned = Number(summary?.accrued?.[keys.profit] || 0);
    const received = Number(summary?.realized?.[keys.profit] || 0);
    const pendingProfit = Math.max(0, earned - received);
    const topProduct = products[0];
    const bestOrder = ordersByProfit[0];
    const shownProducts = allProducts ? products : products.slice(0, PREVIEW);
    const shownOrders = allOrders ? orders : orders.slice(0, PREVIEW);

    return (
        <div className="mx-auto max-w-5xl space-y-7">
            <FadeInItem className="space-y-4 pt-1">
                <h1 className="text-[32px] font-semibold leading-tight tracking-tight lg:text-[40px]">{t("profit.title")}</h1>
                <PeriodFilter
                    period={period}
                    onPeriodChange={setPeriod}
                    fromDate={fromDate}
                    toDate={toDate}
                    onFromDateChange={setFromDate}
                    onToDateChange={setToDate}
                    layoutId="profit-period"
                />
            </FadeInItem>

            <FadeInItem index={1}>
                <HeroCard>
                    <p className="text-[15px] font-medium text-muted-foreground">{t("profit.delivered")}</p>
                    {summaryQ.isLoading ? <Skeleton className="mt-2 h-12 w-48"/> : (
                        <p className="mt-1 truncate text-[44px] font-semibold leading-none tracking-tight tabular-nums">
                            <AnimatedNumber value={earned} format={formatRupees}/>
                        </p>
                    )}
                    <div className="mt-6 grid grid-cols-2 gap-4 border-t border-black/[0.06] dark:border-white/10 pt-4">
                        <div className="min-w-0">
                            <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground"><Dot tone="green"/>{t("profit.received")}</p>
                            <p className="truncate text-[20px] font-semibold tabular-nums"><AnimatedNumber value={received} format={formatRupees}/></p>
                        </div>
                        <div className="min-w-0">
                            <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground"><Dot tone="amber"/>{t("profit.notYet")}</p>
                            <p className="truncate text-[20px] font-semibold tabular-nums"><AnimatedNumber value={pendingProfit} format={formatRupees}/></p>
                        </div>
                    </div>
                    {summary && (
                        <p className="mt-3 text-[13px] text-muted-foreground">
                            {t("profit.monthOrders", {
                                delivered: summary[keys.fulfilled] || 0,
                                paid: summary[keys.realized] || 0,
                            })}
                        </p>
                    )}
                </HeroCard>
            </FadeInItem>

            {summary?.missing_profit_orders_total > 0 && (
                <FadeInItem index={2}>
                    <div className="flex items-start gap-3 rounded-[18px] border border-amber-500/25 bg-amber-500/[0.06] px-4 py-3 text-[14px] text-amber-900 dark:text-amber-200">
                        <Dot tone="amber" className="mt-1.5"/>
                        {t("profit.missing", {count: summary.missing_profit_orders_total})}
                    </div>
                </FadeInItem>
            )}

            {(topProduct || bestOrder) && (
                <FadeInItem index={3}>
                    <SectionLabel>{t("profit.best")}</SectionLabel>
                    <InsetList>
                        {topProduct && (
                            <ListRow title={topProduct.product_name} subtitle={t("profit.bestProduct")}
                                     value={formatRupees(topProduct.profit)}/>
                        )}
                        {bestOrder && (
                            <ListRow href={`/orders/${bestOrder.order_id}`} title={bestOrder.order_number}
                                     subtitle={t("profit.bestOrder")} value={formatRupees(bestOrder.profit)}/>
                        )}
                    </InsetList>
                </FadeInItem>
            )}

            <div className="grid gap-7 @4xl:grid-cols-2">
                <FadeInItem index={4}>
                    <SectionLabel>{t("profit.byProduct")}</SectionLabel>
                    {productsQ.isLoading ? <Skeleton className="h-64 rounded-[22px]"/> : products.length === 0 ? (
                        <InsetList><p className="px-4 py-6 text-center text-[15px] text-muted-foreground">{t("profit.noData")}</p></InsetList>
                    ) : (
                        <InsetList>
                            {shownProducts.map((r) => (
                                <ListRow key={r.product_id} title={r.product_name}
                                         subtitle={t("profit.soldLine", {qty: formatKg(r.quantity_sold_kg), sales: formatRupees(r.revenue), unit: r.unit})}
                                         value={formatRupees(r.profit)}
                                         valueCaption={r.margin_percent == null ? null : t("profit.margin", {pct: r.margin_percent})}/>
                            ))}
                            <MoreButton total={products.length} open={allProducts} onToggle={() => setAllProducts((v) => !v)}/>
                        </InsetList>
                    )}
                </FadeInItem>

                <FadeInItem index={5}>
                    <SectionLabel>{t("profit.byOrder")}</SectionLabel>
                    {ordersQ.isLoading ? <Skeleton className="h-64 rounded-[22px]"/> : orders.length === 0 ? (
                        <InsetList><p className="px-4 py-6 text-center text-[15px] text-muted-foreground">{t("profit.noData")}</p></InsetList>
                    ) : (
                        <InsetList>
                            {shownOrders.map((r) => {
                                const pay = normStatus(r.payment_status);
                                return (
                                    <ListRow key={r.order_id} href={`/orders/${r.order_id}`} title={r.order_number}
                                             subtitle={
                                                 <span className="flex items-center gap-1.5">
                                                     <Dot tone={PAY_TONE[pay] || "gray"}/>
                                                     <span className="truncate">{t(`status.payment.${pay}`)} · {formatDate(r.order_date, lang)}</span>
                                                 </span>
                                             }
                                             value={formatRupees(r.profit)}
                                             valueCaption={t("profit.salesShort", {sales: formatRupees(r.revenue)})}/>
                                );
                            })}
                            <MoreButton total={orders.length} open={allOrders} onToggle={() => setAllOrders((v) => !v)}/>
                        </InsetList>
                    )}
                </FadeInItem>
            </div>
        </div>
    );
}
