'use client'

import {use, useState} from "react";
import Link from "next/link";
import Image from "next/image";
import {useRouter} from "next/navigation";
import {toast} from "sonner";
import {useQuery} from "@tanstack/react-query";
import {
    ArrowLeft, Check, CheckCircle2, Download, IndianRupee, WhatsApp, Pencil, Phone, Trash2, X,
} from "@/components/icons";
import {Button} from "@/components/ui/button";
import {Skeleton} from "@/components/ui/skeleton";
import StatusBadge from "@/components/shared/StatusBadge";
import ConfirmationDialog from "@/components/shared/ConfirmationDialog";
import PaymentSheet from "@/components/orders/PaymentSheet";
import DeliverySheet from "@/components/orders/DeliverySheet";
import {
    useCancelOrder, useDeleteDelivery, useDeleteOrder, useDeletePayment, useInvoice, useOrder,
} from "@/hooks/useOrders";
import {fetchInvoicePdf} from "@/lib/orders";
import {useAuth} from "@/lib/auth-context";
import {useLanguage, useT} from "@/lib/i18n";
import {cn} from "@/lib/utils";
import {formatDate, normStatus, telLink, whatsAppLink} from "@/lib/format";
import {formatKg, formatRupees} from "@/lib/stock";
import {AnimatePresence, AnimatedNumber, FadeInItem, motion} from "@/components/motion";
import {haptic} from "@/lib/haptics";
import {useSendBill, useWhatsAppStatus} from "@/hooks/useWhatsApp";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
const productImage = (img) => (!img ? "/jalaram-bapa-image.png" : img.startsWith("http") ? img : `${API_BASE_URL}${img}`);

function Row({label, value, strong, tone}) {
    return (
        <div className={cn("flex items-center justify-between gap-3", strong ? "text-lg font-bold" : "text-base")}>
            <span className={strong ? "" : "text-muted-foreground"}>{label}</span>
            <span className={cn("tabular-nums", strong ? "" : "font-semibold", tone)}>{value}</span>
        </div>
    );
}

function OrderSkeleton() {
    return (
        <div className="space-y-4">
            <Skeleton className="h-6 w-24"/>
            <Skeleton className="h-9 w-1/2"/>
            <Skeleton className="h-20 w-full rounded-2xl"/>
            <Skeleton className="h-14 w-full rounded-xl"/>
            <Skeleton className="h-64 w-full rounded-2xl"/>
        </div>
    );
}

const TICKS = {
    sending: {mark: "…", cls: "text-muted-foreground"},
    sent: {mark: "✓", cls: "text-muted-foreground"},
    delivered: {mark: "✓✓", cls: "text-muted-foreground"},
    read: {mark: "✓✓", cls: "text-sky-500"},
    failed: {mark: "!", cls: "text-red-600"},
};

/** Who sent the bill from the shop number, when, and WhatsApp's ticks. */
function SendLog({sends}) {
    const t = useT();
    const {lang} = useLanguage();
    return (
        <ul className="divide-y divide-black/[0.06] overflow-hidden rounded-2xl border bg-card sm:col-span-2 dark:divide-white/[0.08]">
            {sends.slice(0, 3).map((m) => {
                const tick = TICKS[m.status] || TICKS.sent;
                const when = new Date(m.created_at).toLocaleString(lang === "en" ? "en-IN" : `${lang}-IN`, {
                    day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
                });
                return (
                    <li key={m.id} className="flex items-center gap-3 px-4 py-2.5 text-[14px]">
                        <WhatsApp className="h-4 w-4 shrink-0 text-emerald-600"/>
                        <span className="min-w-0 flex-1 truncate">
                            {t("wa.sentBy", {name: m.sent_by_name || "—"})} · <span className="text-muted-foreground">{when}</span>
                        </span>
                        <span className={cn("shrink-0 font-semibold", tick.cls)} title={m.error || ""}>
                            {tick.mark} {t(`wa.status.${m.status}`)}
                        </span>
                    </li>
                );
            })}
        </ul>
    );
}

export default function OrderPage({params}) {
    const {id} = use(params);
    const t = useT();
    const {lang} = useLanguage();
    const router = useRouter();
    const {user, activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    const isAdmin = (activeTenant?.role || user?.role) === "admin";

    const {data, isLoading, isError} = useOrder(id);
    const {data: invoice} = useInvoice(id);
    // Delivered order: make the PDF as soon as it opens, so tapping "Send" can open the share menu
    // instantly (phones refuse to open it if we first wait for the download).
    const waStatus = useWhatsAppStatus();
    const sendBill = useSendBill(id);
    const pdf = useQuery({
        queryKey: [tenantId, "invoice", id, "pdf"],
        queryFn: () => fetchInvoicePdf(id),
        staleTime: 5 * 60 * 1000,
        // Only delivered orders have a real bill; pending ones make it on tap (no wasted renders).
        enabled: !!tenantId && normStatus(data?.order?.order_status) === "FULFILLED",
    });
    const cancelOrder = useCancelOrder();
    const deleteOrder = useDeleteOrder();
    const deletePayment = useDeletePayment();
    const deleteDelivery = useDeleteDelivery();

    const [confirm, setConfirm] = useState(null); // "cancel" | "delete" | {payment} | {delivery}
    const [deliverOpen, setDeliverOpen] = useState(false);
    const [payOpen, setPayOpen] = useState(false);
    const [sharing, setSharing] = useState(false);
    const [pdfFile, setPdfFile] = useState(null); // PDF waiting for a second tap (slow network on iPhone)
    const [downloading, setDownloading] = useState(false);

    if (isLoading) return <OrderSkeleton/>;
    if (isError || !data?.order) {
        return <p className="py-20 text-center text-lg font-bold text-red-600">{t("order.notFound")}</p>;
    }

    const order = data.order;
    const money = data.money || {};
    const items = data.items || [];
    const payments = data.payments || [];
    const deliveries = data.deliveries || [];
    const customer = data.customer || {name: order.customer_name, phone: order.customer_phone_number, id: order.customer_id};
    const orderStatus = normStatus(order.order_status);
    const paymentStatus = normStatus(order.payment_status);
    const cancelled = orderStatus === "CANCELLED";
    const canDeliver = ["PENDING", "PARTIAL"].includes(orderStatus);
    const due = Number(money.balance_due || 0);
    const paid = Number(money.amount_paid || 0);
    const summary = invoice?.summary;
    const invoiceNo = invoice?.invoice_number || order.order_number;
    const profit = isAdmin ? items.reduce((s, i) => s + (i.profit ?? 0), 0) : null;

    const shareText = t("order.shareText", {
        name: customer.name,
        invoice: invoiceNo,
        total: formatRupees(money.total ?? order.total),
        paid: formatRupees(paid),
        due: formatRupees(due),
        upi: invoice?.business?.upi_id || "",
    });

    const shopWhatsApp = waStatus.data?.state === "connected";
    const sends = data.whatsapp || [];

    /** Shop number linked: the server sends the PDF straight to the customer from it. */
    const onSendFromShop = () => {
        haptic("select");
        sendBill.mutate(shareText, {
            onSuccess: () => toast.success(t("wa.sentToast", {name: customer.name})),
            onError: (e) => toast.error(t("wa.sendFailed", {reason: e.message})),
        });
    };

    const sendTextOnly = () => window.open(whatsAppLink(customer.phone, shareText), "_blank", "noopener");
    const toFile = (blob) => new File([blob], `${invoiceNo}.pdf`, {type: "application/pdf"});
    const canShareFile = (file) => typeof navigator !== "undefined" && !!navigator.canShare?.({files: [file]});

    const saveFile = (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${invoiceNo}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
    };

    /** Share menu not allowed here (http:// over Wi-Fi, laptop): save the PDF, open the chat, explain. */
    const saveAndOpenChat = (blob) => {
        if (blob) saveFile(blob);
        sendTextOnly();
        if (blob) toast.success(t("order.attachHint"), {duration: 8000});
    };

    const shareFile = async (file) => {
        // File only: when text is sent along, WhatsApp on Android often keeps the text and drops the PDF.
        await navigator.share({files: [file]});
        setPdfFile(null);
    };

    const tryShare = async (file) => {
        try {
            await shareFile(file);
        } catch (e) {
            if (e?.name === "AbortError") return; // he closed the share menu
            if (e?.name === "NotAllowedError") { setPdfFile(file); toast(t("order.tapAgain")); return; }
            saveAndOpenChat(file);
        }
    };

    /**
     * Phones (https): the share menu opens with the bill PDF; he picks WhatsApp and the customer. Elsewhere: PDF is saved and the customer's chat opens with the bill text.
     */
    const onShare = async () => {
        if (pdfFile) return tryShare(pdfFile);
        if (pdf.data) {
            const file = toFile(pdf.data);
            return canShareFile(file) ? tryShare(file) : saveAndOpenChat(pdf.data);
        }
        setSharing(true);
        try {
            const blob = (await pdf.refetch()).data;
            if (!blob) throw new Error("no pdf");
            const file = toFile(blob);
            if (canShareFile(file)) await tryShare(file);
            else saveAndOpenChat(blob);
        } catch {
            toast.error(t("order.pdfFailed"));
            sendTextOnly();
        } finally {
            setSharing(false);
        }
    };

    const onDownload = async () => {
        setDownloading(true);
        try {
            saveFile(pdf.data || (await fetchInvoicePdf(id)));
        } catch {
            toast.error(t("order.downloadFailed"));
        } finally {
            setDownloading(false);
        }
    };

    const confirmProps = {
        cancel: {
            variant: "danger", title: t("order.cancelTitle"), description: t("order.cancelText"),
            confirmText: t("order.cancelConfirm"), onConfirm: () => cancelOrder.mutate({orderId: id}),
        },
        delete: {
            variant: "danger", title: t("order.deleteTitle"), description: t("order.deleteText"),
            confirmText: t("order.deleteConfirm"),
            onConfirm: () => deleteOrder.mutate({orderId: id}, {onSuccess: () => router.replace("/orders")}),
        },
    };
    const activeConfirm = typeof confirm === "string" ? confirmProps[confirm]
        : confirm?.payment ? {
            variant: "danger", title: t("order.removePaymentTitle"),
            description: t("order.removePaymentText", {amount: formatRupees(confirm.payment.amount)}),
            confirmText: t("order.removePaymentConfirm"),
            onConfirm: () => deletePayment.mutate({orderId: id, paymentId: confirm.payment.id}),
        } : confirm?.delivery ? {
            variant: "danger", title: t("delivery.removeTitle"),
            description: t("delivery.removeText"),
            confirmText: t("delivery.removeConfirm"),
            onConfirm: () => deleteDelivery.mutate({orderId: id, deliveryId: confirm.delivery.id}),
        } : null;

    return (
        <div className="mx-auto max-w-3xl space-y-5">
            <Link href="/orders" className="inline-flex h-10 items-center gap-1.5 text-base font-semibold text-blue-600 dark:text-blue-400">
                <ArrowLeft className="h-5 w-5"/> {t("order.back")}
            </Link>

            {/* Header */}
            <div className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <h1 className="text-2xl font-bold sm:text-3xl">{order.order_number}</h1>
                    <span className="text-base text-muted-foreground">{formatDate(order.created_at, lang)}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                    <span key={orderStatus} className="animate-pop-in"><StatusBadge status={orderStatus} type="order"/></span>
                    {!cancelled && <span key={paymentStatus} className="animate-pop-in"><StatusBadge status={paymentStatus} type="payment"/></span>}
                </div>
            </div>

            {/* Customer */}
            <div className="flex items-center gap-3 rounded-2xl border bg-card p-3 sm:p-4">
                <Link href={`/customers/${customer.id}`} className="min-w-0 flex-1">
                    <p className="line-clamp-2 break-words text-lg font-bold leading-snug text-blue-700 dark:text-blue-400">{customer.name}</p>
                    <p className="truncate text-base text-muted-foreground">{customer.phone}{customer.city ? ` · ${customer.city}` : ""}</p>
                </Link>
                <a href={telLink(customer.phone)} aria-label={t("customers.call")}
                   className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 hover:bg-muted">
                    <Phone className="h-5 w-5"/>
                </a>
                <a href={whatsAppLink(customer.phone)} target="_blank" rel="noopener noreferrer" aria-label={t("customers.whatsapp")}
                   className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-600 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/30">
                    <WhatsApp className="h-5 w-5"/>
                </a>
            </div>

            {/* Main actions: what he does most */}
            <AnimatePresence initial={false}>
            {!cancelled && (canDeliver || due > 0) && (
                <motion.div
                    key="main-actions"
                    layout
                    exit={{opacity: 0, height: 0, scale: 0.96, transition: {duration: 0.25}}}
                    className={cn("grid gap-2", canDeliver && due > 0 ? "grid-cols-1 min-[400px]:grid-cols-2" : "grid-cols-1")}
                >
                    {canDeliver && (
                        <Button onClick={() => setDeliverOpen(true)}
                                className="h-14 rounded-xl bg-emerald-600 text-lg font-bold text-white hover:bg-emerald-700">
                            <Check className="h-6 w-6 stroke-[2.5]"/> {orderStatus === "PARTIAL" ? t("orders.deliverMore") : t("order.markDelivered")}
                        </Button>
                    )}
                    {due > 0 && (
                        <Button onClick={() => setPayOpen(true)}
                                className="h-14 rounded-xl bg-blue-600 text-lg font-bold text-white hover:bg-blue-700">
                            <IndianRupee className="h-6 w-6 stroke-[2.5]"/> {t("order.receivePayment")}
                        </Button>
                    )}
                </motion.div>
            )}
            </AnimatePresence>

            {/* The bill */}
            <section className="overflow-hidden rounded-2xl border bg-card">
                <h2 className="border-b px-4 py-3 text-lg font-bold">{t("order.items")}</h2>
                <ul className="divide-y">
                    {items.map((item, i) => (
                        <li key={`${item.product_id}-${i}`} className="flex items-center gap-3 px-4 py-3">
                            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-muted">
                                <Image src={productImage(item.image)} alt="" fill sizes="44px" className="object-cover"/>
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="line-clamp-2 break-words text-base font-semibold leading-snug">{item.product_name}</p>
                                <p className="text-sm tabular-nums text-muted-foreground">
                                    {formatKg(item.quantity_kg)} {t("common.kg", {unit: item.unit})} × {formatRupees(item.price_per_kg)}
                                </p>
                                {orderStatus !== "FULFILLED" && Number(item.delivered_kg) > 0 && (
                                    <p className="text-xs font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                                        {t("delivery.itemDeliveredLine", {
                                            delivered: formatKg(item.delivered_kg),
                                            left: formatKg(item.remaining_kg ?? Math.max(0, Number(item.quantity_kg) - Number(item.delivered_kg))),
                                            unit: item.unit,
                                        })}
                                    </p>
                                )}
                            </div>
                            <p className="shrink-0 text-base font-bold tabular-nums">{formatRupees(item.line_total)}</p>
                        </li>
                    ))}
                </ul>
                <div className="space-y-2 border-t bg-muted/30 px-4 py-4">
                    {summary && (summary.tax > 0 || summary.shipping > 0) && (
                        <>
                            <Row label={t("order.subtotal")} value={formatRupees(summary.subtotal)}/>
                            {summary.tax > 0 && <Row label={t("order.tax", {rate: summary.tax_rate})} value={formatRupees(summary.tax)}/>}
                            {summary.shipping > 0 && <Row label={t("order.shipping", {rate: summary.shipping_rate})} value={formatRupees(summary.shipping)}/>}
                        </>
                    )}
                    <Row strong label={t("order.total")} value={formatRupees(money.total ?? order.total)}
                         tone={cancelled ? "line-through text-muted-foreground" : ""}/>
                    {!cancelled && paid > 0 && (
                        <Row label={t("order.paid")} value={`− ${formatRupees(paid)}`} tone="text-emerald-700 dark:text-emerald-400"/>
                    )}
                    {!cancelled && (
                        due > 0 ? (
                            <div className="mt-1 flex items-center justify-between rounded-xl bg-red-50 px-3 py-2.5 dark:bg-red-500/10">
                                <span className="text-lg font-bold text-red-700 dark:text-red-300">{t("order.due")}</span>
                                <AnimatedNumber value={due} format={formatRupees} className="text-2xl font-bold text-red-700 dark:text-red-300"/>
                            </div>
                        ) : (
                            <div className="animate-pop-in mt-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-lg font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                                <CheckCircle2 className="animate-pop-in h-6 w-6 [animation-delay:150ms]"/> {t("order.fullyPaid")}
                            </div>
                        )
                    )}
                    {isAdmin && profit !== null && !cancelled && (
                        <p className="pt-1 text-right text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                            {t("newOrder.profit", {amount: formatRupees(profit)})}
                        </p>
                    )}
                </div>
            </section>

            {/* Deliveries made */}
            {!cancelled && deliveries.length > 0 && (
                <section className="rounded-2xl border bg-card">
                    <h2 className="border-b px-4 py-3 text-lg font-bold">{t("delivery.historyTitle")}</h2>
                    <ul className="divide-y">
                        {deliveries.map((d, i) => (
                            <FadeInItem as="li" index={i} key={d.id} className="flex items-start gap-3 px-4 py-3">
                                <div className="min-w-0 flex-1 space-y-1">
                                    <p className="text-sm font-semibold text-muted-foreground">
                                        {formatDate(d.created_at, lang)}
                                        {d.delivered_by_name ? ` · ${d.delivered_by_name}` : ""}
                                        {d.note ? ` · ${d.note}` : ""}
                                    </p>
                                    <p className="text-base font-medium">
                                        {(d.items || []).map((di) => `${di.product_name} (${formatKg(di.quantity_kg)} ${t("common.kg", {unit: di.unit})})`).join(", ")}
                                    </p>
                                </div>
                                {isAdmin && orderStatus !== "FULFILLED" && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setConfirm({delivery: d})}
                                        className="h-10 shrink-0 rounded-lg px-3 text-sm font-semibold text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-900/30"
                                    >
                                        {t("order.removePayment")}
                                    </Button>
                                )}
                            </FadeInItem>
                        ))}
                    </ul>
                </section>
            )}

            {/* Payments received */}
            {!cancelled && (
                <section className="rounded-2xl border bg-card">
                    <h2 className="border-b px-4 py-3 text-lg font-bold">{t("order.payments")}</h2>
                    {payments.length === 0 ? (
                        <p className="px-4 py-4 text-base text-muted-foreground">{t("order.noPayments")}</p>
                    ) : (
                        <ul className="divide-y">
                            {payments.map((p, i) => (
                                <FadeInItem as="li" index={i} key={p.id} className="flex items-center gap-3 px-4 py-3">
                                    <div className="min-w-0 flex-1">
                                        <p className="text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{formatRupees(p.amount)}</p>
                                        <p className="truncate text-sm text-muted-foreground">
                                            {formatDate(p.created_at, lang)}{p.note ? ` · ${p.note}` : ""}
                                        </p>
                                    </div>
                                    {isAdmin && (
                                        <button type="button" onClick={() => setConfirm({payment: p})}
                                                className="h-10 shrink-0 rounded-lg px-3 text-sm font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30">
                                            {t("order.removePayment")}
                                        </button>
                                    )}
                                </FadeInItem>
                            ))}
                        </ul>
                    )}
                </section>
            )}

            {order.notes && order.notes !== "Thank You for your Business!" && (
                <section className="rounded-2xl border bg-card px-4 py-3">
                    <p className="text-sm font-semibold text-muted-foreground">{t("order.notes")}</p>
                    <p className="whitespace-pre-wrap text-base">{order.notes}</p>
                </section>
            )}

            {/* Bill + other actions */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {shopWhatsApp ? (
                    <div className="space-y-2 sm:col-span-2">
                        <Button onClick={onSendFromShop} disabled={sendBill.isPending}
                                className="h-14 w-full rounded-xl bg-emerald-600 text-lg font-bold text-white hover:bg-emerald-700">
                            <WhatsApp className={cn("h-6 w-6", sendBill.isPending && "animate-pulse")}/>
                            {sendBill.isPending ? t("wa.sending") : sends.some((m) => m.status !== "failed") ? t("wa.sendAgain") : t("order.shareWhatsApp")}
                        </Button>
                        <p className="text-center text-[13px] text-muted-foreground">
                            {t("wa.fromShop", {phone: waStatus.data?.me?.phone ? `+${waStatus.data.me.phone}` : ""})}
                            {" · "}
                            <button type="button" onClick={() => { haptic("select"); onShare(); }} className="font-medium text-blue-600 underline-offset-2 hover:underline dark:text-blue-400">
                                {t("wa.fromMyPhone")}
                            </button>
                        </p>
                    </div>
                ) : (
                    <Button onClick={() => { haptic("select"); onShare(); }} disabled={sharing}
                            className={cn("h-14 rounded-xl text-lg font-bold sm:col-span-2",
                                pdfFile ? "bg-emerald-700 text-white hover:bg-emerald-800" : "bg-emerald-600 text-white hover:bg-emerald-700")}>
                        <WhatsApp className={cn("h-6 w-6", sharing && "animate-pulse")}/>
                        {sharing ? t("order.sharing") : t("order.shareWhatsApp")}
                    </Button>
                )}
                {sends.length > 0 && <SendLog sends={sends}/>}
                <Button variant="outline" onClick={onDownload} disabled={downloading} className="h-12 rounded-xl border-2 text-base font-bold">
                    <Download className="h-5 w-5"/> {downloading ? t("order.sharing") : t("order.download")}
                </Button>
                {!cancelled && (
                    <Button variant="outline" asChild className="h-12 rounded-xl border-2 text-base font-bold">
                        <Link href={`/orders/${id}/edit`}><Pencil className="h-5 w-5"/> {t("order.edit")}</Link>
                    </Button>
                )}
                {orderStatus === "PENDING" && paid === 0 && (
                    <Button variant="outline" onClick={() => setConfirm("cancel")}
                            className="h-12 rounded-xl border-2 text-base font-bold text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-900/30">
                        <X className="h-5 w-5"/> {t("order.cancel")}
                    </Button>
                )}
                {isAdmin && (
                    <Button variant="ghost" onClick={() => setConfirm("delete")}
                            className="h-12 rounded-xl text-base font-semibold text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-900/30">
                        <Trash2 className="h-5 w-5"/> {t("order.delete")}
                    </Button>
                )}
            </div>

            <DeliverySheet
                open={deliverOpen}
                onOpenChange={setDeliverOpen}
                order={{id, order_number: order.order_number, customer_name: customer.name, items}}
            />
            <PaymentSheet
                open={payOpen}
                onOpenChange={setPayOpen}
                order={{id, order_number: order.order_number, customer_name: customer.name, balance_due: due}}
            />
            <ConfirmationDialog
                open={!!activeConfirm}
                onOpenChange={(o) => !o && setConfirm(null)}
                cancelText={t("common.cancel")}
                {...(activeConfirm || {})}
            />
        </div>
    );
}
