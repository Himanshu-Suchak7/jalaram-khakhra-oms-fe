'use client';

import {useMemo, useState} from "react";
import Image from "next/image";
import {useRouter} from "next/navigation";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "sonner";
import {haptic} from "@/lib/haptics";
import {Check, Lock, Minus, Plus, UserPlus, X} from "@/components/icons";
import {Skeleton} from "@/components/ui/skeleton";
import SearchBox from "@/components/shared/SearchBox";
import CustomerSheet from "@/components/customers/CustomerSheet";
import {useCustomers} from "@/hooks/useOrders";
import {useInventoryItems} from "@/hooks/useInventoryItems";
import {createOrder, updateOrder} from "@/lib/orders";
import {getBusiness} from "@/lib/business";
import {useAuth} from "@/lib/auth-context";
import {useT} from "@/lib/i18n";
import {cn} from "@/lib/utils";
import {normStatus} from "@/lib/format";
import {formatKg, formatRupees, round2} from "@/lib/stock";
import {AnimatePresence, AnimatedNumber, FadeInItem, motion} from "@/components/motion";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
const productImage = (img) => (!img ? "/jalaram-bapa-image.png" : img.startsWith("http") ? img : `${API_BASE_URL}${img}`);
const DEFAULT_NOTE = "Thank You for your Business!";

/** Same rules as the server (routers/orders.py update_order). */
function editModeFor(order) {
    if (!order) return "full";
    const os = normStatus(order.order_status);
    if (os === "CANCELLED") return "none";
    if (os === "FULFILLED") return "notes_only"; // bill issued at delivery: frozen
    if (os === "PARTIAL") return "limited"; // some items already delivered: lock items/customer
    if (Number(order.amount_paid || 0) > 0) return "limited";
    return "full";
}

/** Accept "1", "1.5", "0.25" (max 2 decimals). */
const QTY_RE = /^\d{0,4}(\.\d{0,2})?$/;

function CustomerPicker({onPick}) {
    const t = useT();
    const {data: customers = [], isLoading} = useCustomers();
    const [search, setSearch] = useState("");
    const [addOpen, setAddOpen] = useState(false);

    // Server sends most recent buyers first.
    const visible = useMemo(() => {
        const q = search.trim().toLowerCase();
        const list = q
            ? customers.filter((c) => c.name.toLowerCase().includes(q) || String(c.phone_number).includes(q) ||
                String(c.city || "").toLowerCase().includes(q))
            : customers;
        return list.slice(0, q ? 50 : 12);
    }, [customers, search]);

    return (
        <div className="space-y-3">
            <div className="flex gap-2">
                <div className="min-w-0 flex-1">
                    <SearchBox value={search} onChange={setSearch} placeholder={t("customers.search")}/>
                </div>
                <button
                    type="button"
                    onClick={() => setAddOpen(true)}
                    aria-label={t("customers.add")}
                    className="flex h-14 shrink-0 items-center gap-2 rounded-2xl border-2 border-blue-600 px-4 text-base font-bold text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/30"
                >
                    <UserPlus className="h-6 w-6"/>
                    <span className="hidden sm:inline">{t("customers.add")}</span>
                </button>
            </div>
            {!search && customers.length > 0 && (
                <p className="text-sm font-semibold text-muted-foreground">{t("newOrder.recent")}</p>
            )}
            {isLoading ? (
                <div className="grid gap-2 @xl:grid-cols-2">
                    {Array.from({length: 4}).map((_, i) => <Skeleton key={i} className="h-16 rounded-2xl"/>)}
                </div>
            ) : visible.length === 0 ? (
                <p className="py-6 text-center text-lg font-semibold text-muted-foreground">{t("customers.noMatch")}</p>
            ) : (
                <div className="grid gap-2 @xl:grid-cols-2 @5xl:grid-cols-3">
                    {visible.map((c) => (
                        <button
                            key={c.id}
                            type="button"
                            onClick={() => onPick(c)}
                            className="flex min-h-16 items-center gap-3 rounded-2xl border-2 bg-card px-3 py-2 text-left transition-colors hover:border-blue-400 active:bg-muted"
                        >
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-lg font-bold text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
                                {(c.name || "?").trim().charAt(0).toUpperCase()}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="line-clamp-2 break-words text-base font-bold leading-snug">{c.name}</span>
                                <span className="block truncate text-sm text-muted-foreground">
                                    {c.phone_number}{c.city ? ` · ${c.city}` : ""}
                                </span>
                            </span>
                            {Number(c.balance_due) > 0 && (
                                <span className="shrink-0 text-sm font-bold tabular-nums text-red-600 dark:text-red-400">
                                    {formatRupees(c.balance_due)}
                                </span>
                            )}
                        </button>
                    ))}
                </div>
            )}
            <CustomerSheet open={addOpen} onOpenChange={setAddOpen} customer={null} onSaved={(c) => c?.id && onPick(c)}/>
        </div>
    );
}

function Stepper({value, onChange, max, unit}) {
    const t = useT();
    const num = Number(value) || 0;
    const step = (d) => { haptic("tap"); onChange(String(round2(Math.max(0, num + d)))); };
    return (
        <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => step(-1)} aria-label="−1"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 text-foreground hover:bg-muted active:scale-95">
                <Minus className="h-6 w-6 stroke-[2.5]"/>
            </button>
            <div className="relative min-w-0 flex-1">
                <input
                    type="text"
                    inputMode="decimal"
                    value={value}
                    onChange={(e) => {
                        const v = e.target.value.replace(",", ".");
                        if (QTY_RE.test(v)) onChange(v);
                    }}
                    onFocus={(e) => e.target.select()}
                    aria-label={t("common.kg", {unit})}
                    className={cn(
                        "h-12 w-full rounded-xl border-2 bg-background pr-9 text-center text-xl font-bold tabular-nums outline-none focus:border-blue-500",
                        max !== undefined && num > max ? "border-orange-500" : "border-input"
                    )}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">{t("common.kg", {unit})}</span>
            </div>
            <button type="button" onClick={() => step(1)} aria-label="+1"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white hover:bg-blue-700 active:scale-95">
                <Plus className="h-6 w-6 stroke-[2.5]"/>
            </button>
        </div>
    );
}

/**
 * Fast order entry:
 * 1. tap the customer (recent first, or add new right here)
 * 2. tap products -> 1 kg added; use − / + or type 2.5
 * 3. Save (total always visible at the bottom)
 *
 * order: response of GET /orders/{id} when editing.
 * initialCustomerId: from "/orders/add-order?customer=<id>".
 */
export default function OrderForm({mode = "add", order, initialCustomerId}) {
    const t = useT();
    const router = useRouter();
    const qc = useQueryClient();
    const {user, activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    const isAdmin = (activeTenant?.role || user?.role) === "admin";
    const isEdit = mode === "edit";
    const editMode = isEdit ? editModeFor(order?.order) : "full";
    const itemsLocked = editMode !== "full";

    const {data: inventory, isLoading: productsLoading} = useInventoryItems();
    const products = useMemo(() => inventory?.data ?? [], [inventory]);
    const {data: customers = []} = useCustomers();
    const {data: business} = useQuery({
        queryKey: [tenantId, "business"],
        queryFn: getBusiness,
        enabled: !!tenantId,
        staleTime: 5 * 60 * 1000,
    });

    // Original quantities (editing): these kg are not taken from stock yet while pending.
    const originalQty = useMemo(() => {
        const m = {};
        (order?.items || []).forEach((i) => { m[i.product_id] = (m[i.product_id] || 0) + Number(i.quantity_kg); });
        return m;
    }, [order]);

    const [customer, setCustomer] = useState(() => order?.order ? {
        id: order.order.customer_id,
        name: order.customer?.name || order.order.customer_name,
        phone_number: order.customer?.phone || order.order.customer_phone_number,
        city: order.customer?.city || "",
    } : null);
    // Prefill from ?customer=<id> once the list is loaded.
    const [prefilled, setPrefilled] = useState(false);
    if (!prefilled && !customer && initialCustomerId && customers.length) {
        setPrefilled(true);
        const c = customers.find((x) => String(x.id) === String(initialCustomerId));
        if (c) setCustomer(c);
    }
    const [changingCustomer, setChangingCustomer] = useState(false);

    // {product_id: {qty: "2", price: "120"}}; order of keys = order of adding
    const [lines, setLines] = useState(() => {
        const m = {};
        (order?.items || []).forEach((i) => {
            m[i.product_id] = {qty: String(i.quantity_kg), price: String(i.price_per_kg), name: i.product_name};
        });
        return m;
    });
    const [notes, setNotes] = useState(() => {
        const n = order?.order?.notes || "";
        return n === DEFAULT_NOTE ? "" : n;
    });
    const [showNote, setShowNote] = useState(() => !!notes);
    const [productSearch, setProductSearch] = useState("");
    const [saving, setSaving] = useState(false);

    const byId = useMemo(() => new Map(products.map((p) => [String(p.product_id), p])), [products]);

    const stockFor = (pid) => Number(byId.get(String(pid))?.stock_kg || 0) + (originalQty[pid] || 0);

    const setLine = (pid, patch) => setLines((ls) => ({...ls, [pid]: {...ls[pid], ...patch}}));
    const removeLine = (pid) => setLines((ls) => {
        const next = {...ls};
        delete next[pid];
        return next;
    });
    const toggleProduct = (p) => {
        const pid = String(p.product_id);
        if (lines[pid]) { haptic("tap"); return removeLine(pid); }
        if (!p.has_cost_price) return haptic("error"), toast.error(t("newOrder.noCost"));
        haptic("select");
        setLines((ls) => ({...ls, [pid]: {qty: "1", price: String(p.price_per_kg), name: p.product_name}}));
    };

    const entries = Object.entries(lines);
    const subtotal = round2(entries.reduce((s, [, l]) => s + (Number(l.qty) || 0) * (Number(l.price) || 0), 0));
    const taxRate = Number(business?.tax_rate || 0);
    const shipRate = Number(business?.shipping_rate || 0);
    const total = round2(subtotal + round2(subtotal * taxRate / 100) + round2(subtotal * shipRate / 100));
    const profit = isAdmin ? round2(entries.reduce((s, [pid, l]) => {
        const cost = byId.get(pid)?.cost_price_per_kg;
        return cost == null ? s : s + ((Number(l.price) || 0) - cost) * (Number(l.qty) || 0);
    }, 0)) : null;

    const visibleProducts = useMemo(() => {
        const q = productSearch.trim().toLowerCase();
        return q ? products.filter((p) => p.product_name.toLowerCase().includes(q)) : products;
    }, [products, productSearch]);

    const refreshLists = () => {
        qc.invalidateQueries({queryKey: [tenantId, "orders"]});
        qc.invalidateQueries({queryKey: [tenantId, "customers"]});
        qc.invalidateQueries({queryKey: [tenantId, "customer"]});
        qc.invalidateQueries({queryKey: [tenantId, "dashboard"]});
    };

    const saveEdit = async () => {
        if (editMode === "none") return haptic("error"), toast.error(t("newOrder.locked.none"));
        const items = itemsLocked
            // Locked orders must send back exactly the original items.
            ? order.items.map((i) => ({product_id: i.product_id, quantity_kg: i.quantity_kg, price_per_kg: i.price_per_kg}))
            : entries
                .map(([pid, l]) => ({product_id: pid, quantity_kg: round2(Number(l.qty) || 0), price_per_kg: round2(Number(l.price) || 0)}))
                .filter((i) => i.quantity_kg > 0);
        if (!items.length) return haptic("error"), toast.error(t("newOrder.pickProduct"));
        if (items.some((i) => Number(i.price_per_kg) <= 0)) return haptic("error"), toast.error(t("productForm.priceRequired"));
        const id = order.order.id;
        setSaving(true);
        try {
            await updateOrder(id, {
                customer_id: customer.id,
                customer_name: itemsLocked ? order.order.customer_name : customer.name,
                customer_phone_number: itemsLocked ? order.order.customer_phone_number : customer.phone_number,
                items,
                notes: notes.trim() || null,
            });
            haptic("success"), toast.success(t("newOrder.updated"));
            refreshLists();
            qc.invalidateQueries({queryKey: [tenantId, "order", id]});
            qc.invalidateQueries({queryKey: [tenantId, "invoice", id]});
            router.replace(`/orders/${id}`);
        } catch (err) {
            haptic("error"), toast.error(err?.message || t("newOrder.failed"));
            setSaving(false);
        }
    };

    // New order: save, then open it (the order screen is the bill, ready for WhatsApp).
    const saveAndOpen = async () => {
        if (isEdit) return saveEdit();
        if (!customer) return haptic("error"), toast.error(t("newOrder.pickCustomerFirst"));
        const items = entries
            .map(([pid, l]) => ({product_id: pid, quantity_kg: round2(Number(l.qty) || 0), price_per_kg: round2(Number(l.price) || 0)}))
            .filter((i) => i.quantity_kg > 0);
        if (!items.length) return haptic("error"), toast.error(t("newOrder.pickProduct"));
        if (items.some((i) => i.price_per_kg <= 0)) return haptic("error"), toast.error(t("productForm.priceRequired"));
        setSaving(true);
        try {
            const res = await createOrder({
                customer_id: customer.id,
                customer_name: customer.name,
                customer_phone_number: customer.phone_number,
                items,
                notes: notes.trim() || null,
            });
            haptic("success"), toast.success(t("newOrder.created", {number: res?.order_number || ""}));
            refreshLists();
            router.replace(res?.order_id ? `/orders/${res.order_id}` : "/orders");
        } catch (err) {
            haptic("error"), toast.error(err?.message || t("newOrder.failed"));
            setSaving(false);
        }
    };

    const showPicker = !customer || changingCustomer;

    return (
        <div className="space-y-6 pb-4">
            {isEdit && editMode !== "full" && (
                <div className="flex items-start gap-3 rounded-2xl border-2 border-orange-300 bg-orange-50 px-4 py-3 text-base font-medium text-orange-900 dark:border-orange-500/40 dark:bg-orange-500/10 dark:text-orange-200">
                    <Lock className="mt-0.5 h-5 w-5 shrink-0"/>
                    {t(editMode === "none" ? "newOrder.locked.none" : editMode === "notes_only" ? "newOrder.locked.notes" : "newOrder.locked.limited")}
                </div>
            )}

            {/* 1. Customer */}
            <section className="space-y-3">
                <h2 className="text-xl font-bold">1. {t("newOrder.customer")}</h2>
                {showPicker ? (
                    <>
                        <CustomerPicker onPick={(c) => { setCustomer(c); setChangingCustomer(false); }}/>
                        {customer && (
                            <button type="button" onClick={() => setChangingCustomer(false)}
                                    className="h-11 text-base font-semibold text-muted-foreground underline underline-offset-4">
                                {t("common.cancel")}
                            </button>
                        )}
                    </>
                ) : (
                    <div className="flex items-center gap-3 rounded-2xl border-2 border-emerald-500 bg-emerald-50/60 p-3 dark:bg-emerald-500/10">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                            <Check className="h-6 w-6 stroke-[3]"/>
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 break-words text-lg font-bold leading-snug">{customer.name}</p>
                            <p className="truncate text-sm text-muted-foreground">{customer.phone_number}{customer.city ? ` · ${customer.city}` : ""}</p>
                        </div>
                        {!itemsLocked && (
                            <button type="button" onClick={() => setChangingCustomer(true)}
                                    className="h-11 shrink-0 rounded-xl border-2 bg-background px-3 text-base font-semibold hover:bg-muted">
                                {t("newOrder.change")}
                            </button>
                        )}
                    </div>
                )}
            </section>

            {/* 2. Products */}
            <section className="space-y-3">
                <h2 className="text-xl font-bold">2. {t("newOrder.products")}</h2>

                {itemsLocked ? (
                    <ul className="divide-y rounded-2xl border bg-card">
                        {(order?.items || []).map((i, idx) => (
                            <li key={idx} className="flex items-center justify-between gap-3 px-4 py-3">
                                <div className="min-w-0">
                                    <p className="break-words text-base font-semibold">{i.product_name}</p>
                                    <p className="text-sm tabular-nums text-muted-foreground">{formatKg(i.quantity_kg)} {t("common.kg", {unit: i.unit})} × {formatRupees(i.price_per_kg)}</p>
                                </div>
                                <p className="shrink-0 font-bold tabular-nums">{formatRupees(i.line_total)}</p>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <>
                        {/* Chosen products: quantity + price */}
                        {entries.length > 0 && (
                            <div className="grid gap-2 @3xl:grid-cols-2">
                                <AnimatePresence initial={false} mode="popLayout">
                                {entries.map(([pid, l]) => {
                                    const p = byId.get(pid);
                                    const stock = stockFor(pid);
                                    const qty = Number(l.qty) || 0;
                                    return (
                                        <motion.div
                                            key={pid}
                                            layout
                                            initial={{opacity: 0, scale: 0.9, y: 12}}
                                            animate={{opacity: 1, scale: 1, y: 0}}
                                            exit={{opacity: 0, scale: 0.9, transition: {duration: 0.15}}}
                                            transition={{type: "spring", stiffness: 420, damping: 30}}
                                            className="space-y-2.5 rounded-2xl border-2 border-blue-500 bg-card p-3"
                                        >
                                            <div className="flex items-start gap-2">
                                                <p className="min-w-0 flex-1 break-words text-lg font-bold leading-snug">{p?.product_name || l.name}</p>
                                                <button type="button" onClick={() => removeLine(pid)} aria-label={t("common.delete")}
                                                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30">
                                                    <X className="h-5 w-5"/>
                                                </button>
                                            </div>
                                            <Stepper value={l.qty} max={stock} unit={p?.unit} onChange={(v) => setLine(pid, {qty: v})}/>
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                                                    {t("newOrder.price", {unit: p?.unit})}
                                                    <input
                                                        type="text"
                                                        inputMode="decimal"
                                                        value={l.price}
                                                        onChange={(e) => {
                                                            const v = e.target.value.replace(",", ".");
                                                            if (/^\d{0,6}(\.\d{0,2})?$/.test(v)) setLine(pid, {price: v});
                                                        }}
                                                        className="h-10 w-24 rounded-lg border-2 border-input bg-background px-2 text-base font-semibold tabular-nums text-foreground outline-none focus:border-blue-500"
                                                    />
                                                </label>
                                                <span className="text-lg font-bold tabular-nums">{formatRupees(qty * (Number(l.price) || 0))}</span>
                                            </div>
                                            {qty > stock && (
                                                <p className="text-sm font-semibold text-orange-600 dark:text-orange-400">
                                                    {t("newOrder.maxStock", {qty: formatKg(stock), unit: p?.unit})}
                                                </p>
                                            )}
                                        </motion.div>
                                    );
                                })}
                                </AnimatePresence>
                            </div>
                        )}

                        <SearchBox value={productSearch} onChange={setProductSearch} placeholder={t("newOrder.searchProducts")}/>

                        {productsLoading ? (
                            <div className="grid grid-cols-2 gap-2 @xl:grid-cols-3 @5xl:grid-cols-4">
                                {Array.from({length: 6}).map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl"/>)}
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-2 @xl:grid-cols-3 @5xl:grid-cols-4">
                                {visibleProducts.map((p, idx) => {
                                    const pid = String(p.product_id);
                                    const selected = !!lines[pid];
                                    const stock = stockFor(pid);
                                    const noCost = !p.has_cost_price;
                                    return (
                                        <FadeInItem key={pid} index={idx} className="flex">
                                        <button
                                            type="button"
                                            onClick={() => toggleProduct(p)}
                                            aria-pressed={selected}
                                            className={cn(
                                                "lift relative flex w-full flex-col overflow-hidden rounded-2xl border-2 bg-card text-left",
                                                selected ? "border-blue-600 ring-2 ring-blue-600/30" : "border-border hover:border-blue-400",
                                                noCost && "opacity-60"
                                            )}
                                        >
                                            <div className="relative aspect-[4/3] w-full bg-muted">
                                                <Image src={productImage(p.image)} alt="" fill sizes="(max-width: 640px) 50vw, 240px" className="object-cover"/>
                                                {selected && (
                                                    <span className="animate-pop-in absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-white shadow">
                                                        <Check className="h-5 w-5 stroke-[3]"/>
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex flex-1 flex-col gap-0.5 p-2">
                                                <p className="line-clamp-2 break-words text-sm font-bold leading-snug sm:text-base">{p.product_name}</p>
                                                <p className="text-sm font-semibold tabular-nums">{formatRupees(p.price_per_kg)}{t("common.perKg", {unit: p.unit})}</p>
                                                <p className={cn("mt-auto text-xs font-semibold",
                                                    noCost ? "text-orange-600 dark:text-orange-400"
                                                        : stock <= 0 ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
                                                    {noCost ? t("newOrder.noCost") : stock <= 0 ? t("newOrder.finished") : t("newOrder.inStock", {qty: formatKg(stock), unit: p.unit})}
                                                </p>
                                            </div>
                                        </button>
                                        </FadeInItem>
                                    );
                                })}
                            </div>
                        )}
                    </>
                )}
            </section>

            {/* Note (optional, hidden until needed) */}
            {editMode !== "none" && (
                showNote ? (
                    <section className="space-y-2">
                        <label htmlFor="order-note" className="text-base font-semibold">{t("order.notes")}</label>
                        <textarea id="order-note" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)}
                                  placeholder={t("newOrder.notePlaceholder")}
                                  className="min-h-20 w-full rounded-xl border-2 border-input bg-background px-4 py-3 text-lg outline-none focus:border-blue-500"/>
                    </section>
                ) : (
                    <button type="button" onClick={() => setShowNote(true)}
                            className="h-11 text-base font-semibold text-blue-600 underline-offset-4 hover:underline dark:text-blue-400">
                        + {t("newOrder.addNote")}
                    </button>
                )
            )}

            {/* Total + Save: always visible above the phone's bottom bar */}
            {editMode !== "none" && (
                <div className="sticky bottom-[calc(5.4rem+env(safe-area-inset-bottom))] z-30 lg:bottom-4">
                    <div className="glass flex items-center gap-3 rounded-[1.6rem] p-3">
                        <div className="min-w-0 flex-1">
                            <p className="text-sm text-muted-foreground">
                                {t("order.total")}{entries.length ? ` · ${t("newOrder.selected", {count: entries.length})}` : ""}
                            </p>
                            <p className="truncate text-2xl font-bold">
                                <AnimatedNumber value={itemsLocked ? (order?.money?.total ?? total) : total} format={formatRupees}/>
                            </p>
                            {isAdmin && !itemsLocked && profit > 0 && (
                                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">{t("newOrder.profit", {amount: formatRupees(profit)})}</p>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={saveAndOpen}
                            disabled={saving}
                            className="flex h-14 shrink-0 items-center gap-2 rounded-2xl bg-gradient-to-b from-blue-500 to-blue-700 px-5 text-lg font-bold text-white shadow-lg shadow-blue-600/30 hover:from-blue-600 hover:to-blue-800 disabled:opacity-60 sm:px-8"
                        >
                            <Check className="h-6 w-6 stroke-[2.5]"/>
                            {saving ? t("newOrder.saving") : t("newOrder.save")}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
