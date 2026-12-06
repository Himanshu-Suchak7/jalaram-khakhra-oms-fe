"use client";

import {useState} from "react";
import {IndianRupee} from "@/components/icons";
import ResponsiveModal from "@/components/shared/ResponsiveModal";
import {Button} from "@/components/ui/button";
import {cn} from "@/lib/utils";
import {useT} from "@/lib/i18n";
import {usePhone} from "@/hooks/useMediaQuery";
import {useRecordPayment} from "@/hooks/useOrders";
import {formatRupees, round2} from "@/lib/stock";
import {haptic} from "@/lib/haptics";

const METHODS = ["cash", "upi", "cheque"];

/**
 * order: {id, order_number, customer_name, balance_due}
 * Fast path: tap "Full ₹X" -> tap Save. Part payment: type the amount.
 */
export default function PaymentSheet({open, onOpenChange, order}) {
    const t = useT();
    const isPhone = usePhone();
    const {mutate, isPending} = useRecordPayment();
    const [amount, setAmount] = useState("");
    const [method, setMethod] = useState(null);

    // Fresh form every time the sheet opens for an order.
    const key = `${open}|${order?.id}`;
    const [prevKey, setPrevKey] = useState(key);
    if (key !== prevKey) {
        setPrevKey(key);
        if (open) {
            setAmount("");
            setMethod(null);
        }
    }

    if (!order) return null;

    const due = round2(order.balance_due || 0);
    const value = round2(Number(amount) || 0);
    const tooMuch = value > due;
    const left = round2(Math.max(0, due - value));
    const canSave = value > 0 && !tooMuch && !isPending;

    const save = (e) => {
        e?.preventDefault();
        if (!canSave) return;
        mutate(
            {orderId: order.id, amount: value, note: method ? t(`payment.${method}`) : null},
            {onSuccess: () => onOpenChange(false)}
        );
    };

    return (
        <ResponsiveModal
            open={open}
            onOpenChange={onOpenChange}
            title={t("payment.title")}
            description={`${order.customer_name} · ${order.order_number}`}
            footer={
                <Button
                    type="submit"
                    form="payment-form"
                    disabled={!canSave}
                    className="h-14 w-full rounded-xl bg-blue-600 text-lg font-bold text-white hover:bg-blue-700"
                >
                    <IndianRupee className="h-6 w-6"/>
                    {isPending ? t("common.saving") : value > 0 ? t("payment.button", {amount: formatRupees(value)}) : t("payment.enterAmount")}
                </Button>
            }
        >
            <form id="payment-form" onSubmit={save} className="space-y-5 pb-2">
                <div className="flex items-center justify-between rounded-2xl bg-red-50 px-4 py-3 dark:bg-red-500/10">
                    <span className="text-base font-semibold text-red-700 dark:text-red-300">{t("payment.dueNow")}</span>
                    <span className="text-2xl font-bold tabular-nums text-red-700 dark:text-red-300">{formatRupees(due)}</span>
                </div>

                <div className="space-y-2">
                    <label htmlFor="pay-amount" className="text-base font-semibold">{t("payment.howMuch")}</label>
                    <div className="relative">
                        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-muted-foreground">₹</span>
                        <input
                            id="pay-amount"
                            type="text"
                            inputMode="decimal"
                            autoComplete="off"
                            autoFocus={!isPhone}
                            placeholder="0"
                            value={amount}
                            onChange={(e) => {
                                const v = e.target.value.replace(",", ".");
                                if (/^\d{0,8}(\.\d{0,2})?$/.test(v)) setAmount(v);
                            }}
                            className={cn(
                                "h-16 w-full rounded-2xl border-2 bg-background pl-10 pr-4 text-3xl font-bold tabular-nums outline-none transition-colors focus:border-blue-500",
                                tooMuch ? "border-red-500" : "border-input"
                            )}
                        />
                    </div>
                    {tooMuch ? (
                        <p className="animate-shake text-base font-semibold text-red-600 dark:text-red-400">{t("payment.tooMuch", {max: formatRupees(due)})}</p>
                    ) : value > 0 && left > 0 ? (
                        <p className="text-base font-medium text-muted-foreground">{t("payment.left", {amount: formatRupees(left)})}</p>
                    ) : null}
                </div>

                <button
                    type="button"
                    onClick={() => { haptic("select"); setAmount(String(due)); }}
                    className={cn(
                        "h-14 w-full rounded-xl border-2 text-lg font-bold transition-colors active:scale-[0.99]",
                        value === due
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-emerald-600 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
                    )}
                >
                    {t("payment.full", {amount: formatRupees(due)})}
                </button>

                <div className="space-y-2">
                    <p className="text-base font-semibold">{t("payment.how")}</p>
                    <div className="grid grid-cols-3 gap-2">
                        {METHODS.map((m) => (
                            <button
                                key={m}
                                type="button"
                                onClick={() => { haptic("tap"); setMethod(method === m ? null : m); }}
                                aria-pressed={method === m}
                                className={cn(
                                    "h-12 rounded-xl border-2 text-base font-semibold transition-colors",
                                    method === m ? "border-blue-600 bg-blue-600 text-white" : "border-input hover:border-blue-400"
                                )}
                            >
                                {t(`payment.${m}`)}
                            </button>
                        ))}
                    </div>
                </div>
            </form>
        </ResponsiveModal>
    );
}
