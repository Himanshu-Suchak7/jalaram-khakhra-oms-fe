"use client";

import Link from "next/link";
import {CheckCircle2, ChevronRight} from "@/components/icons";
import {useT} from "@/lib/i18n";
import {formatRupees} from "@/lib/stock";

/** One line of the khata: who, how many orders, how much is still due. */
export default function CustomerCard({customer}) {
    const t = useT();
    const due = Number(customer.balance_due || 0);
    const count = Number(customer.orders_count || 0);
    const initial = (customer.name || "?").trim().charAt(0).toUpperCase();

    return (
        <Link
            href={`/customers/${customer.id}`}
            className="lift tap-soft flex items-center gap-3 rounded-2xl border bg-card p-3 shadow-sm transition-colors hover:bg-muted/40 active:bg-muted/60 sm:p-4"
        >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xl font-bold text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
                {initial}
            </div>
            <div className="min-w-0 flex-1">
                <h3 className="line-clamp-2 break-words text-lg font-bold leading-snug">{customer.name}</h3>
                <p className="truncate text-sm text-muted-foreground">
                    {count === 0 ? t("customers.noOrders") : count === 1 ? t("customers.order") : t("customers.orders", {count})}
                    {customer.city ? ` · ${customer.city}` : ""}
                </p>
            </div>
            <div className="shrink-0 text-right">
                {due > 0 ? (
                    <>
                        <p className="text-lg font-bold tabular-nums text-red-600 dark:text-red-400">{formatRupees(due)}</p>
                        <p className="text-xs font-semibold text-red-600/80 dark:text-red-400/80">{t("customers.due")}</p>
                    </>
                ) : count > 0 ? (
                    <p className="flex items-center gap-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-4 w-4"/> {t("customers.allPaid")}
                    </p>
                ) : null}
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground"/>
        </Link>
    );
}
