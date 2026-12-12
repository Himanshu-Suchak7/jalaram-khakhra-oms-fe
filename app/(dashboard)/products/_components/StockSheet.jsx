"use client";

import {useState} from "react";
import {ArrowRight, Minus, Plus} from "@/components/icons";
import ResponsiveModal from "@/components/shared/ResponsiveModal";
import {Button} from "@/components/ui/button";
import {cn} from "@/lib/utils";
import {useT} from "@/lib/i18n";
import {useAddStock} from "@/hooks/useAddStock";
import {formatKg, round2} from "@/lib/stock";
import {usePhone} from "@/hooks/useMediaQuery";

const QUICK_AMOUNTS = [1, 5, 10, 25];

/**
 * mode: "add" | "remove". item: an inventory item ({product_id, product_name, stock_kg, ...}).
 * Flow: tap +5 (or type) -> tap the big button. Sheet closes at once; the list updates instantly.
 */
export default function StockSheet({open, onOpenChange, item, mode}) {
    const t = useT();
    const isPhone = usePhone();
    const {mutate} = useAddStock();
    const [qty, setQty] = useState("");

    // Start empty each time the sheet opens (reset during render, not in an effect).
    const sheetKey = `${open}|${item?.product_id}|${mode}`;
    const [prevKey, setPrevKey] = useState(sheetKey);
    if (sheetKey !== prevKey) {
        setPrevKey(sheetKey);
        if (open) setQty("");
    }

    if (!item) return null;

    const isAdd = mode === "add";
    const current = Number(item.stock_kg || 0);
    const amount = round2(Number(qty) || 0);
    const maxRemove = Math.max(0, current);
    const tooMuch = !isAdd && amount > maxRemove;
    const after = round2(isAdd ? current + amount : current - amount);
    const canSubmit = amount > 0 && !tooMuch;

    const bump = (n) => setQty((prev) => String(round2((Number(prev) || 0) + n)));

    const submit = (e) => {
        e?.preventDefault();
        if (!canSubmit) return;
        mutate({
            product_id: item.product_id,
            product_name: item.product_name,
            action: isAdd ? "add" : "deduct",
            quantity_kg: amount,
        });
        onOpenChange(false);
    };

    const accent = isAdd
        ? "bg-emerald-600 hover:bg-emerald-700 text-white"
        : "bg-red-600 hover:bg-red-700 text-white";

    return (
        <ResponsiveModal
            open={open}
            onOpenChange={onOpenChange}
            title={`${isAdd ? t("stock.addTitle") : t("stock.removeTitle")}: ${item.product_name}`}
            footer={
                <Button
                    type="submit"
                    form="stock-form"
                    disabled={!canSubmit}
                    className={cn("h-14 w-full rounded-xl text-lg font-bold", accent)}
                >
                    {isAdd ? <Plus className="h-6 w-6"/> : <Minus className="h-6 w-6"/>}
                    {amount > 0
                        ? (isAdd ? t("stock.addButton", {qty: formatKg(amount), unit: item.unit}) : t("stock.removeButton", {qty: formatKg(amount), unit: item.unit}))
                        : t("stock.enterQty", {unit: item.unit})}
                </Button>
            }
        >
            <form id="stock-form" onSubmit={submit} className="space-y-5 pb-2">
                {/* Now -> After */}
                <div className="flex items-center justify-between gap-2 rounded-2xl bg-muted/60 px-4 py-3">
                    <div className="min-w-0">
                        <p className="text-sm font-medium text-muted-foreground">{t("stock.current")}</p>
                        <p className="text-2xl font-bold tabular-nums">{formatKg(current)} <span className="text-base font-semibold">{t("common.kg", {unit: item.unit})}</span></p>
                    </div>
                    <ArrowRight className="h-6 w-6 shrink-0 text-muted-foreground"/>
                    <div className="min-w-0 text-right">
                        <p className="text-sm font-medium text-muted-foreground">{t("stock.after")}</p>
                        <p className={cn("text-2xl font-bold tabular-nums",
                            amount > 0 && (isAdd ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"),
                            tooMuch && "text-muted-foreground line-through")}>
                            {formatKg(after)} <span className="text-base font-semibold">{t("common.kg", {unit: item.unit})}</span>
                        </p>
                    </div>
                </div>

                {/* Amount */}
                <div className="space-y-2">
                    <label htmlFor="stock-qty" className="text-base font-semibold">{t("stock.howMuch", {unit: item.unit})}</label>
                    <div className="relative">
                        <input
                            id="stock-qty"
                            type="text"
                            inputMode="decimal"
                            autoComplete="off"
                            autoFocus={!isPhone}
                            placeholder="0"
                            value={qty}
                            onChange={(e) => {
                                // digits and one decimal point, max 2 decimals
                                const v = e.target.value.replace(",", ".");
                                if (/^\d{0,6}(\.\d{0,2})?$/.test(v)) setQty(v);
                            }}
                            className={cn(
                                "h-16 w-full rounded-2xl border-2 bg-background pl-4 pr-14 text-3xl font-bold tabular-nums outline-none transition-colors",
                                "focus:border-blue-500",
                                tooMuch ? "border-red-500" : "border-input"
                            )}
                        />
                        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-lg font-semibold text-muted-foreground">
                            {t("common.kg", {unit: item.unit})}
                        </span>
                    </div>
                    {tooMuch && (
                        <p className="text-base font-semibold text-red-600 dark:text-red-400">
                            {t("stock.tooMuch", {max: formatKg(maxRemove), unit: item.unit})}
                        </p>
                    )}
                </div>

                {/* Quick amounts: each tap adds to the box (+5 +5 = 10) */}
                <div className="grid grid-cols-5 gap-2">
                    {QUICK_AMOUNTS.map((n) => (
                        <button
                            key={n}
                            type="button"
                            onClick={() => bump(n)}
                            className="h-12 rounded-xl border-2 border-input bg-background text-lg font-bold tabular-nums transition-colors hover:border-blue-400 active:scale-95 active:bg-muted"
                        >
                            +{n}
                        </button>
                    ))}
                    <button
                        type="button"
                        onClick={() => setQty("")}
                        className="h-12 rounded-xl bg-muted text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground active:scale-95"
                    >
                        {t("stock.clear")}
                    </button>
                </div>
            </form>
        </ResponsiveModal>
    );
}
