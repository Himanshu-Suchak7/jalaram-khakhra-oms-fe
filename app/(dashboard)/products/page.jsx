'use client'

import {Suspense, useMemo, useState} from "react";
import {useSearchParams} from "next/navigation";
import {AnimatedNumber, FadeInItem} from "@/components/motion";
import Image from "next/image";
import {AlertTriangle, Minus, PackageOpen, Pencil, Plus, Search, X} from "@/components/icons";
import {Skeleton} from "@/components/ui/skeleton";
import {Button} from "@/components/ui/button";
import PageHeader from "@/components/shared/PageHeader";
import StatusBadge from "@/components/shared/StatusBadge";
import {cn} from "@/lib/utils";
import {useAuth} from "@/lib/auth-context";
import {useT} from "@/lib/i18n";
import {useInventoryItems} from "@/hooks/useInventoryItems";
import {formatKg, formatRupees, stockStatus} from "@/lib/stock";
import StockSheet from "./_components/StockSheet";
import ProductEditSheet from "./_components/ProductEditSheet";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;
const FALLBACK_IMAGE = "/jalaram-bapa-image.png";

function productImage(image) {
    if (!image) return FALLBACK_IMAGE;
    return image.startsWith("http") ? image : `${API_BASE_URL}${image}`;
}

const FILTERS = [
    {key: "all", label: "products.filter.all"},
    {key: "LOW_STOCK", label: "products.filter.low"},
    {key: "OUT_OF_STOCK", label: "products.filter.out"},
];

function ProductCard({item, isAdmin, onAdd, onRemove, onEdit}) {
    const t = useT();
    const status = stockStatus(item.stock_kg, item.min_stock_kg);
    const stockColor = {
        OK: "text-foreground",
        LOW_STOCK: "text-orange-600 dark:text-orange-400",
        OUT_OF_STOCK: "text-red-600 dark:text-red-400",
    }[status];

    return (
        <article className="flex flex-col gap-3 rounded-2xl border bg-card p-3 shadow-sm sm:p-4">
            <div className="flex gap-3">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-muted sm:h-20 sm:w-20">
                    <Image src={productImage(item.image)} alt="" fill sizes="80px" className="object-cover"/>
                </div>
                <div className="min-w-0 flex-1">
                    <h2 className="line-clamp-2 break-words text-lg font-bold leading-snug">{item.product_name}</h2>
                    <p className="text-base font-semibold text-blue-600 dark:text-blue-400">
                        {formatRupees(item.price_per_kg)}<span className="text-sm font-medium text-muted-foreground">{t("common.perKg", {unit: item.unit})}</span>
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <p className={cn("text-2xl font-bold tabular-nums", stockColor)}>
                    <AnimatedNumber value={item.stock_kg} format={formatKg}/> <span className="text-base font-semibold">{t("common.kg", {unit: item.unit})}</span>
                </p>
                <StatusBadge status={status} type="inventory"/>
            </div>

            {isAdmin && item.has_cost_price === false && (
                <button
                    type="button"
                    onClick={onEdit}
                    className="flex items-start gap-2 rounded-xl bg-amber-50 p-2.5 text-left text-sm font-medium text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0"/>
                    {t("products.noCost")}
                </button>
            )}

            {isAdmin && (
                <div className="mt-auto grid grid-cols-[1fr_1fr_auto] gap-2">
                    <Button
                        onClick={onAdd}
                        className="h-12 rounded-xl bg-emerald-600 px-2 text-base font-bold text-white hover:bg-emerald-700"
                    >
                        <Plus className="h-5 w-5 stroke-[2.5]"/> {t("products.addStock")}
                    </Button>
                    <Button
                        variant="outline"
                        onClick={onRemove}
                        disabled={Number(item.stock_kg) <= 0}
                        className="h-12 rounded-xl border-2 px-2 text-base font-bold text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-900/30"
                    >
                        <Minus className="h-5 w-5 stroke-[2.5]"/> {t("products.removeStock")}
                    </Button>
                    <Button
                        variant="outline"
                        onClick={onEdit}
                        aria-label={`${t("common.edit")} ${item.product_name}`}
                        className="h-12 w-12 rounded-xl border-2 p-0"
                    >
                        <Pencil className="h-5 w-5"/>
                    </Button>
                </div>
            )}
        </article>
    );
}

function CardSkeleton() {
    return (
        <div className="flex flex-col gap-3 rounded-2xl border bg-card p-3 sm:p-4">
            <div className="flex gap-3">
                <Skeleton className="h-16 w-16 rounded-xl sm:h-20 sm:w-20"/>
                <div className="flex-1 space-y-2"><Skeleton className="h-6 w-3/4"/><Skeleton className="h-5 w-1/3"/></div>
            </div>
            <Skeleton className="h-8 w-1/2"/>
            <Skeleton className="h-12 w-full rounded-xl"/>
        </div>
    );
}

function ProductsScreen() {
    const params = useSearchParams();
    const t = useT();
    const {user} = useAuth();
    const isAdmin = user?.role === "admin";
    const {data, isLoading, isError, refetch} = useInventoryItems();
    const items = useMemo(() => data?.data ?? [], [data]);

    const [search, setSearch] = useState("");
    // Home "Low stock" tile opens this page already filtered.
    const [filter, setFilter] = useState(() => (["LOW_STOCK", "OUT_OF_STOCK"].includes(params.get("filter")) ? params.get("filter") : "all"));
    const [stockSheet, setStockSheet] = useState({open: false, item: null, mode: "add"});
    const [editSheet, setEditSheet] = useState({open: false, item: null});

    const withStatus = useMemo(
        () => items.map((i) => ({...i, _status: stockStatus(i.stock_kg, i.min_stock_kg)})),
        [items]
    );

    const counts = useMemo(() => ({
        all: withStatus.length,
        LOW_STOCK: withStatus.filter((i) => i._status === "LOW_STOCK").length,
        OUT_OF_STOCK: withStatus.filter((i) => i._status === "OUT_OF_STOCK").length,
    }), [withStatus]);

    const visible = useMemo(() => {
        const q = search.trim().toLowerCase();
        return withStatus.filter((i) =>
            (filter === "all" || i._status === filter) &&
            (!q || i.product_name.toLowerCase().includes(q))
        );
    }, [withStatus, filter, search]);

    // Keep the sheet's item in sync with fresh numbers after an update.
    const liveStockItem = stockSheet.item && (items.find((i) => i.product_id === stockSheet.item.product_id) ?? stockSheet.item);

    return (
        <div className="space-y-4 lg:space-y-6">
            <PageHeader
                title={t("products.title")}
                description={!isLoading && !isError ? t("products.count", {count: counts.all}) : undefined}
                buttonContent={isAdmin ? t("products.add") : undefined}
                buttonIcon={isAdmin ? Plus : undefined}
                onButtonClick={isAdmin ? () => setEditSheet({open: true, item: null}) : undefined}
            />

            {/* Search + filters */}
            <div className="space-y-3">
                <div className="relative">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"/>
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t("products.search")}
                        className="h-14 w-full rounded-2xl border-2 border-input bg-background pl-12 pr-12 text-lg outline-none transition-colors focus:border-blue-500 [&::-webkit-search-cancel-button]:hidden"
                    />
                    {search && (
                        <button
                            type="button"
                            onClick={() => setSearch("")}
                            aria-label={t("common.close")}
                            className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
                        >
                            <X className="h-5 w-5"/>
                        </button>
                    )}
                </div>

                <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0 [scrollbar-width:none]">
                    {FILTERS.map((f) => {
                        const active = filter === f.key;
                        const n = counts[f.key];
                        return (
                            <button
                                key={f.key}
                                type="button"
                                onClick={() => setFilter(f.key)}
                                aria-pressed={active}
                                className={cn(
                                    "flex h-11 shrink-0 items-center gap-1.5 rounded-full border-2 px-3 text-base font-semibold transition-colors sm:gap-2 sm:px-4",
                                    active
                                        ? "border-blue-600 bg-blue-600 text-white"
                                        : "border-input bg-background text-foreground hover:border-blue-400"
                                )}
                            >
                                {t(f.label)}
                                <span className={cn(
                                    "min-w-6 rounded-full px-1.5 text-sm tabular-nums",
                                    active ? "bg-white/25" :
                                        f.key === "OUT_OF_STOCK" && n > 0 ? "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300" :
                                            f.key === "LOW_STOCK" && n > 0 ? "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300" :
                                                "bg-muted"
                                )}>
                                    {isLoading ? "–" : n}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {isError ? (
                <div className="flex flex-col items-center gap-4 rounded-2xl border p-10 text-center">
                    <p className="text-lg font-bold text-red-600">{t("products.loadError")}</p>
                    <Button onClick={() => refetch()} variant="outline" className="h-12 rounded-xl px-8 text-base">{t("common.retry")}</Button>
                </div>
            ) : isLoading ? (
                <div className="grid gap-3 @xl:grid-cols-2 @5xl:grid-cols-3 lg:gap-4">
                    {Array.from({length: 6}).map((_, i) => <CardSkeleton key={i}/>)}
                </div>
            ) : items.length === 0 ? (
                <div className="flex flex-col items-center gap-4 rounded-3xl border-2 border-dashed p-10 text-center">
                    <PackageOpen className="h-16 w-16 text-blue-400"/>
                    <h2 className="text-2xl font-bold">{t("products.empty")}</h2>
                    <p className="text-lg text-muted-foreground">{isAdmin ? t("products.emptyHint") : t("products.askAdmin")}</p>
                    {isAdmin && (
                        <Button onClick={() => setEditSheet({open: true, item: null})}
                                className="h-14 rounded-xl bg-blue-600 px-8 text-lg font-bold text-white hover:bg-blue-700">
                            <Plus className="h-6 w-6"/> {t("products.add")}
                        </Button>
                    )}
                </div>
            ) : visible.length === 0 ? (
                <p className="py-16 text-center text-lg font-semibold text-muted-foreground">{t("products.noMatch")}</p>
            ) : (
                <div className="grid gap-3 @xl:grid-cols-2 @5xl:grid-cols-3 lg:gap-4">
                    {visible.map((item, i) => (
                        <FadeInItem key={`${filter}-${item.product_id}`} index={i} className="flex [&>*]:w-full">
                        <ProductCard
                            item={item}
                            isAdmin={isAdmin}
                            onAdd={() => setStockSheet({open: true, item, mode: "add"})}
                            onRemove={() => setStockSheet({open: true, item, mode: "remove"})}
                            onEdit={() => setEditSheet({open: true, item})}
                        />
                        </FadeInItem>
                    ))}
                </div>
            )}

            {isAdmin && (
                <>
                    <StockSheet
                        open={stockSheet.open}
                        onOpenChange={(open) => setStockSheet((s) => ({...s, open}))}
                        item={liveStockItem}
                        mode={stockSheet.mode}
                    />
                    <ProductEditSheet
                        open={editSheet.open}
                        onOpenChange={(open) => setEditSheet((s) => ({...s, open}))}
                        item={editSheet.item}
                    />
                </>
            )}
        </div>
    );
}

export default function ProductsPage() {
    return (
        <Suspense fallback={null}>
            <ProductsScreen/>
        </Suspense>
    );
}
