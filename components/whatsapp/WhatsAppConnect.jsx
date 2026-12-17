"use client";

import {useState} from "react";
import Image from "next/image";
import {WhatsApp} from "@/components/icons";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Skeleton} from "@/components/ui/skeleton";
import ConfirmationDialog from "@/components/shared/ConfirmationDialog";
import {AnimatePresence, motion} from "@/components/motion";
import {Dot} from "@/components/premium";
import {useConnectWhatsApp, useLogoutWhatsApp, usePairWhatsApp, useWhatsAppStatus} from "@/hooks/useWhatsApp";
import {useT} from "@/lib/i18n";
import {haptic} from "@/lib/haptics";

const pretty = (p) => (p ? `+${p.slice(0, p.length - 10)} ${p.slice(-10, -5)} ${p.slice(-5)}` : "");

/** Owner only: link the shop's WhatsApp number once (like WhatsApp Web). */
export default function WhatsAppConnect() {
    const t = useT();
    const status = useWhatsAppStatus();
    const connect = useConnectWhatsApp();
    const pair = usePairWhatsApp();
    const logout = useLogoutWhatsApp();
    const [useCode, setUseCode] = useState(false);
    const [phone, setPhone] = useState("");
    const [confirmOut, setConfirmOut] = useState(false);

    const s = status.data;
    const state = s?.state;
    // A pairing code only lives while that QR session lives.
    const code = state === "qr" ? pair.data?.code : null;

    let body;
    if (status.isLoading) {
        body = <Skeleton className="h-24 rounded-2xl"/>;
    } else if (s && s.whatsapp_enabled === false) {
        body = (
            <p className="text-[15px] text-muted-foreground">
                WhatsApp integration is disabled for this workspace. Contact your platform administrator to enable it.
            </p>
        );
    } else if (!s?.configured) {
        body = <p className="text-[15px] text-muted-foreground">{t("wa.notSetUp")}</p>;
    } else if (state === "offline") {
        body = <p className="flex items-center gap-2 text-[15px] text-amber-700 dark:text-amber-300"><Dot tone="amber"/>{t("wa.offline")}</p>;
    } else if (state === "connected") {
        body = (
            <div className="space-y-4">
                <div className="flex items-center gap-3">
                    <span className="relative flex h-3 w-3">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60"/>
                        <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500"/>
                    </span>
                    <div className="min-w-0">
                        <p className="text-[17px] font-semibold">{t("wa.connected")}</p>
                        <p className="text-[15px] tabular-nums text-muted-foreground">{s.me?.name ? `${s.me.name} · ` : ""}{pretty(s.me?.phone)}</p>
                    </div>
                </div>
                <p className="text-[15px] text-muted-foreground">{t("wa.connectedHelp")}</p>
                <Button variant="outline" onClick={() => setConfirmOut(true)}
                        className="h-11 rounded-xl border-2 font-semibold text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400">
                    {t("wa.disconnect")}
                </Button>
            </div>
        );
    } else if (state === "qr" || state === "connecting" || connect.isPending) {
        body = (
            <div className="grid gap-5 @2xl:grid-cols-[auto_1fr] @2xl:items-start">
                <div className="mx-auto flex h-[264px] w-[264px] items-center justify-center rounded-2xl border bg-white p-3">
                    <AnimatePresence mode="wait">
                        {s.qr && !useCode ? (
                            <motion.div key={s.qr} initial={{opacity: 0, scale: 0.96}} animate={{opacity: 1, scale: 1}} exit={{opacity: 0}}>
                                <Image src={s.qr} alt={t("wa.qrAlt")} width={240} height={240} unoptimized className="rounded-lg"/>
                            </motion.div>
                        ) : code ? (
                            <motion.p key="code" initial={{opacity: 0, y: 6}} animate={{opacity: 1, y: 0}}
                                      className="select-all text-center font-mono text-[34px] font-bold tracking-[0.12em] text-zinc-900">
                                {code}
                            </motion.p>
                        ) : (
                            <Skeleton key="wait" className="h-[230px] w-[230px] rounded-xl"/>
                        )}
                    </AnimatePresence>
                </div>
                <div className="space-y-3">
                    <ol className="list-decimal space-y-1.5 pl-5 text-[15px]">
                        <li>{t("wa.step1")}</li>
                        <li>{t("wa.step2")}</li>
                        <li>{useCode ? t("wa.step3code") : t("wa.step3qr")}</li>
                    </ol>
                    {!useCode ? (
                        <button type="button" onClick={() => { haptic("select"); setUseCode(true); }}
                                className="text-[15px] font-medium text-blue-600 dark:text-blue-400">
                            {t("wa.useCode")}
                        </button>
                    ) : (
                        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); pair.mutate(phone); }}>
                            <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel"
                                   placeholder={t("wa.phonePlaceholder")} className="h-12 rounded-xl text-base"/>
                            <Button type="submit" disabled={pair.isPending || phone.replace(/\D/g, "").length < 10}
                                    className="h-12 shrink-0 rounded-xl bg-emerald-600 px-4 font-semibold text-white hover:bg-emerald-700">
                                {pair.isPending ? "…" : t("wa.getCode")}
                            </Button>
                        </form>
                    )}
                </div>
            </div>
        );
    } else {
        body = (
            <div className="space-y-4">
                <p className="text-[15px] text-muted-foreground">{t("wa.intro")}</p>
                <Button onClick={() => { haptic("select"); setUseCode(false); pair.reset(); connect.mutate(); }}
                        className="h-12 rounded-xl bg-emerald-600 px-5 text-base font-bold text-white hover:bg-emerald-700">
                    <WhatsApp className="h-5 w-5"/> {t("wa.connect")}
                </Button>
            </div>
        );
    }

    return (
        <section className="@container rounded-[22px] border border-black/[0.06] bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:p-5 dark:border-white/10">
            <div className="mb-4 flex items-center gap-3">
                <span className="icon-chip flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                    <WhatsApp className="h-5 w-5"/>
                </span>
                <h2 className="text-[19px] font-semibold">{t("wa.title")}</h2>
            </div>
            {body}
            <ConfirmationDialog
                open={confirmOut}
                onOpenChange={setConfirmOut}
                variant="danger"
                title={t("wa.disconnectTitle")}
                description={t("wa.disconnectText")}
                confirmText={t("wa.disconnect")}
                cancelText={t("common.cancel")}
                isPending={logout.isPending}
                onConfirm={() => logout.mutate(undefined, {onSettled: () => setConfirmOut(false)})}
            />
        </section>
    );
}
