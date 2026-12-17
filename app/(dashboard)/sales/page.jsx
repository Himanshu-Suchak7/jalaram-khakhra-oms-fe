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
import {getSalesOrders, getSalesProducts, getSalesSummary} from "@/lib/sales";

const PERIOD_KEY = {
    today: "today",
    month: "month",
    all: "all",
    custom: "range",
};
const PREVIEW = 6;
const PAY_TONE = {PAID: "green", PARTIAL: "amber", UNPAID: "red"};

function MoreButton({total, open, onToggle}) {
    const t = useT();
    if (total <= PREVIEW) return null;
    return (
        <Button
            type="button"
            variant="ghost"
            onClick={onToggle}
            className="h-12 w-full rounded-none text-[15px] font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
        >
            {open ? t("profit.showLess") : t("profit.showAll", {count: total})}
        </Button>
    );
}

export default function SalesPage() {
    const t = useT();
    const {activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    const {lang} = useLanguage();
    const [period, setPeriod] = useState("month");
    const [fromDate, setFromDate] = useState(monthStartIstIso);
    const [toDate, setToDate] = useState(todayIstIso);
    const [allProducts, setAllProducts] = useState(false);
    const [allOrders, setAllOrders] = useState(false);

    const dateParams = useMemo(() => getPeriodDates(period, fromDate, toDate), [period, fromDate, toDate]);
    const summaryParams = period === "custom" ? dateParams : {};

    const summaryQ = useQuery({
        queryKey: [tenantId, "sales-summary", summaryParams],
        queryFn: () => getSalesSummary(summaryParams),
        enabled: !!tenantId,
    });
    const productsQ = useQuery({
        queryKey: [tenantId, "sales-products", dateParams],
        queryFn: () => getSalesProducts(dateParams),
        enabled: !!tenantId,
    });
    const ordersQ = useQuery({
        queryKey: [tenantId, "sales-orders", dateParams],
        queryFn: () => getSalesOrders(dateParams),
        enabled: !!tenantId,
    });

    const summary = summaryQ.data;
    const products = useMemo(() => productsQ.data?.items ?? [], [productsQ.data]);
    const orders = useMemo(() => ordersQ.data?.orders ?? [], [ordersQ.data]);
    const ordersByTotal = useMemo(() => [...orders].sort((a, b) => (b.total || 0) - (a.total || 0)), [orders]);

    if (summaryQ.isError || productsQ.isError || ordersQ.isError) {
        return <p className="py-20 text-center text-lg font-semibold text-red-600">{t("sales.loadError")}</p>;
    }

    const block = summary?.[PERIOD_KEY[period]] || {};
    const totalSales = Number(block.total_sales || 0);
    const received = Number(block.received || 0);
    const pending = Number(block.pending || 0);
    const topProduct = products[0];
    const bestOrder = ordersByTotal[0];
    const shownProducts = allProducts ? products : products.slice(0, PREVIEW);
    const shownOrders = allOrders ? orders : orders.slice(0, PREVIEW);

    return (
        <div className="mx-auto max-w-5xl space-y-7">
            <FadeInItem className="space-y-4 pt-1">
                <h1 className="text-[32px] font-semibold leading-tight tracking-tight lg:text-[40px]">{t("sales.title")}</h1>
                <PeriodFilter
                    period={period}
                    onPeriodChange={setPeriod}
                    fromDate={fromDate}
                    toDate={toDate}
                    onFromDateChange={setFromDate}
                    onToDateChange={setToDate}
                    layoutId="sales-period"
                />
            </FadeInItem>

            <FadeInItem index={1}>
                <HeroCard>
                    <p className="text-[15px] font-medium text-muted-foreground">{t("sales.delivered")}</p>
                    {summaryQ.isLoading ? <Skeleton className="mt-2 h-12 w-48"/> : (
                        <p className="mt-1 truncate text-[44px] font-semibold leading-none tracking-tight tabular-nums">
                            <AnimatedNumber value={totalSales} format={formatRupees}/>
                        </p>
                    )}
                    <div className="mt-6 grid grid-cols-2 gap-4 border-t border-black/[0.06] pt-4 dark:border-white/10">
                        <div className="min-w-0">
                            <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground"><Dot tone="green"/>{t("profit.received")}</p>
                            <p className="truncate text-[20px] font-semibold tabular-nums"><AnimatedNumber value={received} format={formatRupees}/></p>
                        </div>
                        <div className="min-w-0">
                            <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground"><Dot tone="amber"/>{t("profit.notYet")}</p>
                            <p className="truncate text-[20px] font-semibold tabular-nums"><AnimatedNumber value={pending} format={formatRupees}/></p>
                        </div>
                    </div>
                    {summary && (
                        <p className="mt-3 text-[13px] text-muted-foreground">
                            {t("profit.monthOrders", {
                                delivered: block.orders_count || 0,
                                paid: block.paid_orders_count || 0,
                            })}
                        </p>
                    )}
                </HeroCard>
            </FadeInItem>

            {(topProduct || bestOrder) && (
                <FadeInItem index={2}>
                    <SectionLabel>{t("profit.best")}</SectionLabel>
                    <InsetList>
                        {topProduct && (
                            <ListRow
                                title={topProduct.product_name}
                                subtitle={t("sales.bestProduct")}
                                value={formatRupees(topProduct.revenue)}
                            />
                        )}
                        {bestOrder && (
                            <ListRow
                                href={`/orders/${bestOrder.order_id}`}
                                title={bestOrder.order_number}
                                subtitle={t("sales.bestOrder", {customer: bestOrder.customer_name})}
                                value={formatRupees(bestOrder.total)}
                            />
                        )}
                    </InsetList>
                </FadeInItem>
            )}

            <div className="grid gap-7 @4xl:grid-cols-2">
                <FadeInItem index={3}>
                    <SectionLabel>{t("sales.byProduct")}</SectionLabel>
                    {productsQ.isLoading ? <Skeleton className="h-64 rounded-[22px]"/> : products.length === 0 ? (
                        <InsetList><p className="px-4 py-6 text-center text-[15px] text-muted-foreground">{t("sales.noData")}</p></InsetList>
                    ) : (
                        <InsetList>
                            {shownProducts.map((r) => (
                                <ListRow
                                    key={r.product_id}
                                    title={r.product_name}
                                    subtitle={t("sales.soldQty", {qty: formatKg(r.quantity_sold_kg), unit: r.unit})}
                                    value={formatRupees(r.revenue)}
                                />
                            ))}
                            <MoreButton total={products.length} open={allProducts} onToggle={() => setAllProducts((v) => !v)}/>
                        </InsetList>
                    )}
                </FadeInItem>

                <FadeInItem index={4}>
                    <SectionLabel>{t("sales.byOrder")}</SectionLabel>
                    {ordersQ.isLoading ? <Skeleton className="h-64 rounded-[22px]"/> : orders.length === 0 ? (
                        <InsetList><p className="px-4 py-6 text-center text-[15px] text-muted-foreground">{t("sales.noData")}</p></InsetList>
                    ) : (
                        <InsetList>
                            {shownOrders.map((r) => {
                                const pay = normStatus(r.payment_status);
                                return (
                                    <ListRow
                                        key={r.order_id}
                                        href={`/orders/${r.order_id}`}
                                        title={r.order_number}
                                        subtitle={
                                            <span className="flex items-center gap-1.5">
                                                <Dot tone={PAY_TONE[pay] || "gray"}/>
                                                <span className="truncate">{r.customer_name} · {formatDate(r.order_date, lang)}</span>
                                            </span>
                                        }
                                        value={formatRupees(r.total)}
                                        valueCaption={r.balance_due > 0 ? t("orders.due", {amount: formatRupees(r.balance_due)}) : t(`status.payment.${pay}`)}
                                    />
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
