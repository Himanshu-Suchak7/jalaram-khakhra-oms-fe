"use client";

import {useMemo, useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {toast} from "sonner";
import ResponsiveModal from "@/components/shared/ResponsiveModal";
import {Button} from "@/components/ui/button";
import {Eye, Send, Share2} from "@/components/icons";
import {Monogram} from "@/components/premium";
import {useCustomers} from "@/hooks/useOrders";
import {useSendCatalogue, useWhatsAppStatus} from "@/hooks/useWhatsApp";
import {useAuth} from "@/lib/auth-context";
import {CATALOGUE_FILE_NAME, fetchCataloguePdf} from "@/lib/catalogue";
import {useT} from "@/lib/i18n";
import {haptic} from "@/lib/haptics";
import {cn} from "@/lib/utils";

const digitsOf = (v) => String(v || "").replace(/\D/g, "");
/** Last 10 digits of an Indian mobile number, or "" if it isn't one yet. */
const mobile10 = (v) => {
    const d = digitsOf(v);
    if (d.length === 10) return d;
    if (d.length === 12 && d.startsWith("91")) return d.slice(2);
    return "";
};

/**
 * "Send catalogue": type a number (or pick a customer) and the catalogue PDF goes from the
 * shop's WhatsApp. If the shop WhatsApp isn't linked, it opens the phone's share menu instead.
 */
export default function CatalogueSheet({open, onOpenChange, initialPhone = "", initialName = ""}) {
    const t = useT();
    const [phone, setPhone] = useState(initialPhone);
    const [picked, setPicked] = useState(initialName);

    // Fresh form each time it opens.
    const [prevOpen, setPrevOpen] = useState(open);
    if (open !== prevOpen) {
        setPrevOpen(open);
        if (open) {
            setPhone(initialPhone);
            setPicked(initialName);
        }
    }

    const {activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    const wa = useWhatsAppStatus({enabled: open});
    const connected = wa.data?.state === "connected";
    const send = useSendCatalogue();
    const customers = useCustomers();
    // Start making the PDF as soon as the sheet opens, so "See" and "Share" are instant.
    const pdf = useQuery({
        queryKey: [tenantId, "catalogue-pdf"],
        queryFn: fetchCataloguePdf,
        enabled: open && !!tenantId,
        staleTime: 5 * 60 * 1000,
        retry: 1,
    });

    const number = mobile10(phone);
    const typed = phone.trim();
    const suggestions = useMemo(() => {
        if (picked || typed.length < 2) return [];
        const q = typed.toLowerCase();
        const qd = digitsOf(typed);
        return (customers.data || [])
            .filter((c) => c.status !== "INACTIVE" && c.phone_number && (
                c.name.toLowerCase().includes(q) || (qd.length >= 3 && digitsOf(c.phone_number).includes(qd))
            ))
            .slice(0, 4);
    }, [customers.data, typed, picked]);

    const pick = (c) => {
        haptic("select");
        setPhone(mobile10(c.phone_number) || digitsOf(c.phone_number));
        setPicked(c.name);
    };

    const onSend = (e) => {
        e?.preventDefault();
        if (!number || send.isPending) return;
        send.mutate(number, {
            onSuccess: () => {
                toast.success(t("catalogue.sent", {to: picked || number}));
                onOpenChange(false);
            },
            onError: (err) => toast.error(t("catalogue.failed", {reason: err.message})),
        });
    };

    const getPdf = async () => pdf.data || (await pdf.refetch()).data;

    const onSee = async () => {
        haptic("tap");
        // Open the tab now (phones block pop-ups opened after waiting), fill it when ready.
        const tab = pdf.data ? null : window.open("", "_blank");
        try {
            const blob = await getPdf();
            if (!blob) throw new Error();
            const url = URL.createObjectURL(blob);
            if (tab) tab.location.href = url; else window.open(url, "_blank");
            setTimeout(() => URL.revokeObjectURL(url), 60000);
        } catch {
            tab?.close();
            toast.error(t("catalogue.pdfFailed"));
        }
    };

    const onShareFromPhone = async () => {
        haptic("tap");
        try {
            const blob = await getPdf();
            if (!blob) throw new Error("no pdf");
            const file = new File([blob], CATALOGUE_FILE_NAME, {type: "application/pdf"});
            if (navigator.canShare?.({files: [file]})) {
                await navigator.share({files: [file]});
                return;
            }
            // Laptop / http: save the PDF and open the chat.
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = CATALOGUE_FILE_NAME;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 10000);
            if (number) window.open(`https://wa.me/91${number}`, "_blank", "noopener");
            toast.success(t("order.attachHint"), {duration: 8000});
        } catch (e) {
            if (e?.name === "AbortError") return;
            toast.error(t("catalogue.pdfFailed"));
        }
    };

    const preparing = pdf.isFetching && !pdf.data;

    return (
        <ResponsiveModal
            open={open}
            onOpenChange={onOpenChange}
            title={t("catalogue.title")}
            description={t("catalogue.subtitle")}
            footer={
                <div className="space-y-2">
                    {connected ? (
                        <Button
                            type="submit"
                            form="catalogue-form"
                            disabled={!number || send.isPending}
                            className="h-14 w-full rounded-xl bg-emerald-600 text-lg font-bold text-white hover:bg-emerald-700"
                        >
                            <Send className="h-5 w-5"/>
                            {send.isPending ? t("catalogue.sending") : t("catalogue.send")}
                        </Button>
                    ) : (
                        <Button
                            type="button"
                            onClick={onShareFromPhone}
                            className="h-14 w-full rounded-xl bg-emerald-600 text-lg font-bold text-white hover:bg-emerald-700"
                        >
                            <Share2 className="h-5 w-5"/> {t("catalogue.shareFromPhone")}
                        </Button>
                    )}
                    {connected ? (
                        <button type="button" onClick={onShareFromPhone}
                                className="h-10 w-full text-base font-semibold text-muted-foreground hover:text-foreground">
                            {t("catalogue.orFromPhone")}
                        </button>
                    ) : null}
                </div>
            }
        >
            <form id="catalogue-form" onSubmit={onSend} className="space-y-4 pb-2">
                <div className="space-y-2">
                    <label htmlFor="catalogue-phone" className="text-base font-semibold">{t("catalogue.whoTo")}</label>
                    <input
                        id="catalogue-phone"
                        type="text"
                        inputMode="text"
                        autoComplete="off"
                        placeholder={t("catalogue.phonePh")}
                        value={phone}
                        onChange={(e) => { setPhone(e.target.value.slice(0, 40)); setPicked(""); }}
                        className={cn(
                            "h-14 w-full rounded-2xl border-2 bg-background px-4 text-xl font-semibold outline-none transition-colors focus:border-emerald-500",
                            "border-input"
                        )}
                    />
                    {picked ? (
                        <p className="text-base font-medium text-emerald-700 dark:text-emerald-400">✓ {picked} · {number}</p>
                    ) : typed && !number && !suggestions.length ? (
                        <p className="text-sm text-muted-foreground">{t("catalogue.phoneHint")}</p>
                    ) : null}
                </div>

                {suggestions.length ? (
                    <div className="overflow-hidden rounded-2xl border bg-background">
                        {suggestions.map((c) => (
                            <button
                                key={c.id}
                                type="button"
                                onClick={() => pick(c)}
                                className="flex min-h-[56px] w-full items-center gap-3 px-4 py-2 text-left hover:bg-muted/50 active:bg-muted"
                            >
                                <Monogram name={c.name}/>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-base font-semibold">{c.name}</span>
                                    <span className="block text-sm text-muted-foreground">{c.phone_number}</span>
                                </span>
                            </button>
                        ))}
                    </div>
                ) : null}

                <button
                    type="button"
                    onClick={onSee}
                    disabled={pdf.isError && !pdf.data}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border-2 text-base font-semibold hover:bg-muted disabled:opacity-60"
                >
                    <Eye className="h-5 w-5"/>
                    {preparing ? t("catalogue.preparing") : t("catalogue.see")}
                </button>

                <p className="text-sm leading-relaxed text-muted-foreground">
                    {connected ? t("catalogue.fromShop") : t("catalogue.notLinked")}
                </p>
            </form>
        </ResponsiveModal>
    );
}
