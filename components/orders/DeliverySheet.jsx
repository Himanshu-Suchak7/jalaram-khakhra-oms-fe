"use client";

import {useState} from "react";
import {Check, Package} from "@/components/icons";
import ResponsiveModal from "@/components/shared/ResponsiveModal";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {Skeleton} from "@/components/ui/skeleton";
import {cn} from "@/lib/utils";
import {useT} from "@/lib/i18n";
import {useOrder, useRecordDelivery} from "@/hooks/useOrders";
import {formatKg, round2} from "@/lib/stock";
import {haptic} from "@/lib/haptics";

/**
 * Record full or partial delivery for an order.
 * Fast path: tap "Deliver all remaining" -> 1 tap.
 * Part delivery: enter qty for the items being delivered now -> Save.
 * `order` needs {id, order_number, customer_name} and optionally `items`.
 */
export default function DeliverySheet({open, onOpenChange, order}) {
    const t = useT();
    const {mutate, isPending} = useRecordDelivery();
    const needFetch = open && !!order?.id && !Array.isArray(order?.items);
    const {data: fetched, isLoading} = useOrder(needFetch ? order?.id : null);

    const [qtyMap, setQtyMap] = useState({});
    const [note, setNote] = useState("");

    const key = `${open}|${order?.id}`;
    const [prevKey, setPrevKey] = useState(key);
    if (key !== prevKey) {
        setPrevKey(key);
        if (open) {
            setQtyMap({});
            setNote("");
        }
    }

    if (!order) return null;

    const rawItems = Array.isArray(order.items) ? order.items : (fetched?.items || []);
    const pendingItems = rawItems
        .map((item) => {
            const ordered = round2(item.quantity_kg || 0);
            const delivered = round2(item.delivered_kg || 0);
            const remaining = round2(Math.max(0, item.remaining_kg ?? (ordered - delivered)));
            return {...item, ordered, delivered, remaining};
        })
        .filter((i) => i.remaining > 0);

    const totalRemaining = round2(pendingItems.reduce((s, i) => s + i.remaining, 0));

    const entries = pendingItems.map((item) => {
        const raw = qtyMap[item.id] ?? "";
        const val = round2(Number(raw) || 0);
        const tooMuch = val > item.remaining;
        return {item, raw, val, tooMuch};
    });

    const totalSelected = round2(entries.reduce((s, e) => s + e.val, 0));
    const hasError = entries.some((e) => e.tooMuch);
    const canSave = totalSelected > 0 && !hasError && !isPending;

    const setItemQty = (itemId, value) => {
        setQtyMap((prev) => ({...prev, [itemId]: value}));
    };

    const deliverAll = () => {
        if (isPending || pendingItems.length === 0) return;
        haptic("select");
        mutate(
            {
                orderId: order.id,
                items: pendingItems.map((i) => ({order_item_id: i.id, quantity_kg: i.remaining})),
                note: note.trim() || null,
            },
            {onSuccess: () => onOpenChange(false)}
        );
    };

    const savePartial = (e) => {
        e?.preventDefault();
        if (!canSave) return;
        const items = entries
            .filter((e) => e.val > 0)
            .map((e) => ({order_item_id: e.item.id, quantity_kg: e.val}));
        mutate(
            {orderId: order.id, items, note: note.trim() || null},
            {onSuccess: () => onOpenChange(false)}
        );
    };

    return (
        <ResponsiveModal
            open={open}
            onOpenChange={onOpenChange}
            title={t("delivery.title")}
            description={`${order.customer_name} · ${order.order_number}`}
            footer={
                <Button
                    type="submit"
                    form="delivery-form"
                    disabled={!canSave}
                    className="h-14 w-full rounded-xl bg-emerald-600 text-lg font-bold text-white hover:bg-emerald-700"
                >
                    <Check className="h-6 w-6 stroke-[2.5]"/>
                    {isPending
                        ? t("common.saving")
                        : totalSelected > 0
                            ? t("delivery.button", {qty: formatKg(totalSelected)})
                            : t("delivery.enterQty")}
                </Button>
            }
        >
            <form id="delivery-form" onSubmit={savePartial} className="space-y-4 pb-2">
                {needFetch && isLoading ? (
                    <div className="space-y-3">
                        <Skeleton className="h-14 w-full rounded-xl"/>
                        <Skeleton className="h-20 w-full rounded-2xl"/>
                        <Skeleton className="h-20 w-full rounded-2xl"/>
                    </div>
                ) : (
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={deliverAll}
                            disabled={isPending || pendingItems.length === 0}
                            className="h-14 w-full gap-2 rounded-xl border-2 border-emerald-600 text-lg font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
                        >
                            <Package className="h-5 w-5"/>
                            {t("delivery.allRemaining", {qty: formatKg(totalRemaining)})}
                        </Button>

                        <p className="text-sm font-semibold text-muted-foreground">{t("delivery.partHint")}</p>

                        <ul className="divide-y rounded-2xl border bg-card">
                            {entries.map(({item, raw, val, tooMuch}) => (
                                <li key={item.id} className="space-y-2 p-3">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0 flex-1">
                                            <p className="line-clamp-2 break-words text-base font-bold leading-snug">{item.product_name}</p>
                                            <p className="text-sm tabular-nums text-muted-foreground">
                                                {item.delivered > 0
                                                    ? t("delivery.itemProgress", {
                                                        ordered: formatKg(item.ordered),
                                                        delivered: formatKg(item.delivered),
                                                        left: formatKg(item.remaining),
                                                        unit: t("common.kg", {unit: item.unit}),
                                                    })
                                                    : t("delivery.itemLeft", {
                                                        left: formatKg(item.remaining),
                                                        unit: t("common.kg", {unit: item.unit}),
                                                    })}
                                            </p>
                                        </div>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant={val === item.remaining ? "default" : "outline"}
                                            onClick={() => {
                                                haptic("select");
                                                setItemQty(item.id, val === item.remaining ? "" : String(item.remaining));
                                            }}
                                            className={cn(
                                                "h-9 shrink-0 rounded-lg px-3 text-sm font-bold",
                                                val === item.remaining && "bg-emerald-600 text-white hover:bg-emerald-700"
                                            )}
                                        >
                                            {t("delivery.max")}
                                        </Button>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Input
                                            type="text"
                                            inputMode="decimal"
                                            autoComplete="off"
                                            placeholder="0"
                                            value={raw}
                                            aria-invalid={tooMuch}
                                            onChange={(e) => {
                                                const v = e.target.value.replace(",", ".");
                                                if (/^\d{0,6}(\.\d{0,2})?$/.test(v)) setItemQty(item.id, v);
                                            }}
                                            className={cn(
                                                "h-12 w-full rounded-xl border-2 bg-background px-3 text-xl font-bold tabular-nums focus-visible:border-emerald-500 md:text-xl",
                                                tooMuch && "border-red-500"
                                            )}
                                        />
                                        <span className="shrink-0 text-base font-semibold text-muted-foreground">
                                            {t("common.kg", {unit: item.unit})}
                                        </span>
                                    </div>
                                    {tooMuch && (
                                        <p className="text-sm font-semibold text-red-600 dark:text-red-400">
                                            {t("delivery.tooMuch", {
                                                max: formatKg(item.remaining),
                                                unit: t("common.kg", {unit: item.unit}),
                                            })}
                                        </p>
                                    )}
                                </li>
                            ))}
                        </ul>

                        <div className="space-y-1.5">
                            <Label htmlFor="delivery-note" className="text-sm font-semibold text-muted-foreground">
                                {t("delivery.noteLabel")}
                            </Label>
                            <Input
                                id="delivery-note"
                                type="text"
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                placeholder={t("delivery.notePlaceholder")}
                                className="h-11 rounded-xl bg-background px-3 text-base md:text-base"
                            />
                        </div>
                    </>
                )}
            </form>
        </ResponsiveModal>
    );
}
