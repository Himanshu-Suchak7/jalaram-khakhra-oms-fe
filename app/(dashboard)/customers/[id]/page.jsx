'use client'

import {use, useMemo, useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {ArrowLeft, BookOpen, WhatsApp, Pencil, Phone, Plus} from "@/components/icons";
import CatalogueSheet from "@/components/catalogue/CatalogueSheet";
import {InsetList, ListRow} from "@/components/premium";
import {Skeleton} from "@/components/ui/skeleton";
import OrderCard from "@/components/orders/OrderCard";
import CustomerSheet from "@/components/customers/CustomerSheet";
import {useOrderQuickActions} from "@/components/orders/useOrderQuickActions";
import {useCustomer, useOrders} from "@/hooks/useOrders";
import {useAuth} from "@/lib/auth-context";
import {useLanguage, useT} from "@/lib/i18n";
import {formatRupees} from "@/lib/stock";
import {formatDate, telLink, whatsAppLink} from "@/lib/format";
import {NEW_ORDER_HREF} from "@/lib/nav";
import {AnimatedNumber, FadeInItem} from "@/components/motion";

function Stat({label, value, tone}) {
    return (
        <div className="min-w-0 rounded-2xl bg-muted/60 px-3 py-3">
            <p className="truncate text-sm font-medium text-muted-foreground">{label}</p>
            <p className={`truncate text-lg font-bold tabular-nums sm:text-xl ${tone || ""}`}>
                <AnimatedNumber value={value} format={formatRupees}/>
            </p>
        </div>
    );
}

export default function CustomerPage({params}) {
    const {id} = use(params);
    const t = useT();
    const router = useRouter();
    const {user} = useAuth();
    const isAdmin = user?.role === "admin";
    const {data: customer, isLoading, isError} = useCustomer(id);
    const {data: ordersData, isLoading: ordersLoading} = useOrders({customer_id: id});
    const orders = useMemo(() => ordersData?.data ?? [], [ordersData]);
    const [editOpen, setEditOpen] = useState(false);
    const [catalogueOpen, setCatalogueOpen] = useState(false);
    const {lang} = useLanguage();
    const qa = useOrderQuickActions();

    if (isLoading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-6 w-28"/>
                <Skeleton className="h-10 w-2/3"/>
                <Skeleton className="h-28 w-full rounded-2xl"/>
                <Skeleton className="h-14 w-full rounded-xl"/>
            </div>
        );
    }
    if (isError || !customer) {
        return <p className="py-20 text-center text-lg font-bold text-red-600">{t("customers.notFound")}</p>;
    }

    const due = Number(customer.balance_due || 0);
    const reminder = t("customers.reminder", {name: customer.name, due: formatRupees(due)});

    return (
        <div className="space-y-5">
            <Link href="/orders?tab=customers" className="inline-flex h-10 items-center gap-1.5 text-base font-semibold text-blue-600 dark:text-blue-400">
                <ArrowLeft className="h-5 w-5"/> {t("orders.tab.customers")}
            </Link>

            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <h1 className="break-words text-2xl font-bold leading-tight sm:text-3xl">{customer.name}</h1>
                    <p className="text-base text-muted-foreground">
                        {customer.phone_number}{customer.city ? ` · ${customer.city}` : ""}
                    </p>
                    {customer.address && <p className="text-sm text-muted-foreground">{customer.address}</p>}
                </div>
                {/* Editing customers is admin-only on the server. */}
                {isAdmin && <button
                    type="button"
                    onClick={() => setEditOpen(true)}
                    aria-label={t("customers.edit")}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 hover:bg-muted"
                >
                    <Pencil className="h-5 w-5"/>
                </button>}
            </div>

            {/* Khata */}
            <div className="grid grid-cols-3 gap-2">
                <Stat label={t("customers.billed")} value={customer.total_billed}/>
                <Stat label={t("customers.received")} value={customer.total_paid} tone="text-emerald-700 dark:text-emerald-400"/>
                <Stat label={t("customers.due")} value={due} tone={due > 0 ? "text-red-600 dark:text-red-400" : ""}/>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <Link
                    href={`${NEW_ORDER_HREF}?customer=${customer.id}`}
                    className="col-span-2 flex h-14 items-center justify-center gap-2 rounded-xl bg-blue-600 text-lg font-bold text-white hover:bg-blue-700 sm:col-span-1"
                >
                    <Plus className="h-6 w-6"/> {t("customers.newOrder")}
                </Link>
                <a href={telLink(customer.phone_number)}
                   className="flex h-14 items-center justify-center gap-2 rounded-xl border-2 text-lg font-bold hover:bg-muted">
                    <Phone className="h-5 w-5"/> {t("customers.call")}
                </a>
                <a href={whatsAppLink(customer.phone_number, due > 0 ? reminder : "")} target="_blank" rel="noopener noreferrer"
                   className="flex h-14 items-center justify-center gap-2 rounded-xl border-2 border-emerald-600 text-lg font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/30">
                    <WhatsApp className="h-5 w-5"/> {t("customers.whatsapp")}
                </a>
            </div>

            {/* Catalogue: send it, and see when it was last sent */}
            <InsetList>
                <ListRow
                    onClick={() => setCatalogueOpen(true)}
                    leading={<span className="flex h-9 w-9 items-center justify-center icon-chip rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"><BookOpen className="icon-wiggle h-[18px] w-[18px]"/></span>}
                    title={t("catalogue.title")}
                    subtitle={customer.catalogue_sent.length
                        ? t("catalogue.lastSent", {
                            date: formatDate(customer.catalogue_sent[0].at, lang),
                            by: customer.catalogue_sent[0].sent_by_name || "",
                        })
                        : t("catalogue.neverSent")}
                />
            </InsetList>
            <CatalogueSheet
                open={catalogueOpen}
                onOpenChange={setCatalogueOpen}
                initialPhone={customer.phone_number}
                initialName={customer.name}
            />

            <section className="space-y-3">
                <h2 className="text-xl font-bold">{t("customers.ordersTitle")}</h2>
                {ordersLoading ? (
                    <Skeleton className="h-28 w-full rounded-2xl"/>
                ) : orders.length === 0 ? (
                    <p className="rounded-2xl border-2 border-dashed p-8 text-center text-lg text-muted-foreground">{t("customers.noOrders")}</p>
                ) : (
                    <div className="grid gap-3 @3xl:grid-cols-2">
                        {orders.map((o, i) => (
                            <FadeInItem key={o.id} index={i}>
                                <OrderCard order={o} showCustomer={false} onDeliver={qa.deliver} onReceive={qa.receive}/>
                            </FadeInItem>
                        ))}
                    </div>
                )}
            </section>

            {qa.dialogs}
            <CustomerSheet
                open={editOpen}
                onOpenChange={setEditOpen}
                customer={customer}
                canDelete={isAdmin}
                onDeleted={() => router.replace("/orders?tab=customers")}
            />
        </div>
    );
}
