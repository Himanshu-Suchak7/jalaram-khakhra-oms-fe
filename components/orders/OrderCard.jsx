"use client";

import Link from "next/link";
import {Check, IndianRupee, ChevronRight} from "@/components/icons";
import StatusBadge from "@/components/shared/StatusBadge";
import {Button} from "@/components/ui/button";
import {useLanguage, useT} from "@/lib/i18n";
import {formatDate, normStatus} from "@/lib/format";
import {formatKg, formatRupees} from "@/lib/stock";

/**
 * One order in a list. Tap the card to open the order (which is also the bill).
 * Quick buttons show only when there is something to do:
 *  - "Delivered" while the order is pending
 *  - "Receive ₹" while money is due
 */
export default function OrderCard({order, onDeliver, onReceive, showCustomer = true}) {
    const t = useT();
    const {lang} = useLanguage();
    const orderStatus = normStatus(order.order_status);
    const paymentStatus = normStatus(order.payment_status);
    const due = Number(order.balance_due || 0);
    const canDeliver = ["PENDING", "PARTIAL"].includes(orderStatus) && onDeliver;
    const canReceive = orderStatus !== "CANCELLED" && due > 0 && onReceive;
    const cancelled = orderStatus === "CANCELLED";

    return (
        <article className="lift overflow-hidden rounded-2xl border bg-card shadow-sm">
            <Link href={`/orders/${order.id}`} className="tap-soft flex gap-2 p-3 transition-colors hover:bg-muted/40 active:bg-muted/60 sm:p-4">
                <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                        <h3 className="line-clamp-2 min-w-0 break-words text-lg font-bold leading-snug">
                            {showCustomer ? order.customer_name : order.order_number}
                        </h3>
                        <p className={`shrink-0 text-lg font-bold tabular-nums ${cancelled ? "text-muted-foreground line-through" : ""}`}>
                            {formatRupees(order.total_amount)}
                        </p>
                    </div>
                    <p className="text-sm text-muted-foreground">
                        {showCustomer && <>{order.order_number} · </>}
                        {formatDate(order.created_at, lang)}
                        {order.items_count ? <> · {order.items_count === 1 ? t("orders.item") : t("orders.items", {count: order.items_count})}</> : null}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <StatusBadge status={orderStatus} type="order"/>
                        {orderStatus === "PARTIAL" && Number(order.total_kg) > 0 && (
                            <span className="text-sm font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                                {t("orders.partDeliveredProgress", {
                                    delivered: formatKg(order.delivered_kg || 0),
                                    total: formatKg(order.total_kg),
                                })}
                            </span>
                        )}
                        {!cancelled && <StatusBadge status={paymentStatus} type="payment"/>}
                        {!cancelled && due > 0 && paymentStatus === "PARTIAL" && (
                            <span className="text-sm font-bold text-red-600 dark:text-red-400">
                                {t("orders.due", {amount: formatRupees(due)})}
                            </span>
                        )}
                    </div>
                </div>
                <ChevronRight className="mt-1 h-5 w-5 shrink-0 self-center text-muted-foreground"/>
            </Link>

            {(canDeliver || canReceive) && (
                <div className={`grid gap-2 border-t p-2.5 sm:px-4 ${canDeliver && canReceive ? "grid-cols-2" : "grid-cols-1"}`}>
                    {canDeliver && (
                        <Button
                            variant="outline"
                            onClick={() => onDeliver(order)}
                            className="h-11 rounded-xl border-2 text-base font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
                        >
                            <Check className="h-5 w-5 stroke-[2.5]"/> {orderStatus === "PARTIAL" ? t("orders.deliverMore") : t("orders.markDelivered")}
                        </Button>
                    )}
                    {canReceive && (
                        <Button
                            variant="outline"
                            onClick={() => onReceive(order)}
                            className="h-11 rounded-xl border-2 text-base font-bold text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/30"
                        >
                            <IndianRupee className="h-5 w-5 stroke-[2.5]"/> {t("orders.receive")}
                        </Button>
                    )}
                </div>
            )}
        </article>
    );
}
