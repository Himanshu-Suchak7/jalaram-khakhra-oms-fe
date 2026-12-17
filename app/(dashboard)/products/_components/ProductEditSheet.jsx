"use client";

import {useEffect, useMemo, useRef, useState} from "react";
import {Check, Plus, Trash2} from "@/components/icons";
import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "sonner";
import {haptic} from "@/lib/haptics";
import ResponsiveModal from "@/components/shared/ResponsiveModal";
import ConfirmationDialog from "@/components/shared/ConfirmationDialog";
import {Button} from "@/components/ui/button";
import {cn} from "@/lib/utils";
import {useAuth} from "@/lib/auth-context";
import {useT} from "@/lib/i18n";
import {addUnit, createProduct, deleteProduct, getUnits, updateMinStock, updateProduct} from "@/lib/product";
import {addInventoryTransaction} from "@/lib/inventory";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

const FALLBACK_IMAGE = "/jalaram-bapa-image.png";

function imageUrl(image) {
    if (!image) return null;
    return image.startsWith("http") ? image : `${API_BASE_URL}${image}`;
}

const emptyForm = {name: "", price: "", cost: "", minStock: "", openingStock: "", unit: "kg"};

/** Searchable unit list; a unit that is not there yet can be added with one tap. */
function UnitPicker({value, onChange}) {
    const t = useT();
    const {activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    const queryClient = useQueryClient();
    const [search, setSearch] = useState("");
    const {data} = useQuery({queryKey: [tenantId, "product-units"], queryFn: getUnits, enabled: !!tenantId, staleTime: 5 * 60 * 1000});
    const units = data?.units?.length ? data.units : ["kg"];
    const typed = search.trim().replace(/\s+/g, " ").toLowerCase();
    const shown = typed ? units.filter((u) => u.includes(typed)) : units;
    const canAdd = typed.length > 0 && typed.length <= 30 && !units.includes(typed);

    const add = useMutation({
        mutationFn: () => addUnit(typed),
        onSuccess: (res) => {
            haptic("success");
            queryClient.invalidateQueries({queryKey: [tenantId, "product-units"]});
            onChange(res?.unit || typed);
            setSearch("");
        },
        onError: (err) => { haptic("error"); toast.error(err?.message || t("productForm.failed")); },
    });

    const pick = (u) => { haptic("tap"); onChange(u); setSearch(""); };

    return (
        <div className="space-y-2">
            <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    e.preventDefault();
                    if (shown.length === 1 && !canAdd) pick(shown[0]);
                    else if (canAdd && !add.isPending) add.mutate();
                }}
                placeholder={t("productForm.unitSearch")}
                autoComplete="off"
                autoCapitalize="none"
                className={inputClass(false)}
            />
            <div className="flex flex-wrap gap-2">
                {shown.map((u) => (
                    <button
                        key={u}
                        type="button"
                        onClick={() => pick(u)}
                        className={cn(
                            "flex h-11 items-center gap-1.5 rounded-xl border-2 px-4 text-base font-semibold transition-colors",
                            u === value ? "border-blue-600 bg-blue-600 text-white" : "border-input bg-background hover:border-blue-400"
                        )}
                    >
                        {u === value && <Check className="h-4 w-4"/>}{u}
                    </button>
                ))}
                {canAdd && (
                    <button
                        type="button"
                        onClick={() => add.mutate()}
                        disabled={add.isPending}
                        className="flex h-11 items-center gap-1.5 rounded-xl border-2 border-dashed border-emerald-500 px-4 text-base font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
                    >
                        <Plus className="h-4 w-4"/>{t("productForm.unitAdd", {name: typed})}
                    </button>
                )}
                {!canAdd && shown.length === 0 && <p className="text-sm text-muted-foreground">{t("productForm.unitNone")}</p>}
            </div>
        </div>
    );
}

function Field({label, error, children, hint}) {
    return (
        <div className="space-y-1.5">
            <label className="block text-base font-semibold">{label}</label>
            {children}
            {hint && !error && <p className="text-sm text-muted-foreground">{hint}</p>}
            {error && <p className="text-sm font-semibold text-red-600 dark:text-red-400">{error}</p>}
        </div>
    );
}

const inputClass = (error) => cn(
    "h-14 w-full rounded-xl border-2 bg-background px-4 text-lg font-medium outline-none transition-colors focus:border-blue-500",
    error ? "border-red-500" : "border-input"
);

/** Decimal-only input that keeps the phone's number keyboard. */
function NumberInput({value, onChange, error, prefix, suffix, ...rest}) {
    return (
        <div className="relative">
            {prefix && <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg font-semibold text-muted-foreground">{prefix}</span>}
            <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={value}
                onChange={(e) => {
                    const v = e.target.value.replace(",", ".");
                    if (/^\d{0,7}(\.\d{0,2})?$/.test(v)) onChange(v);
                }}
                className={cn(inputClass(error), "tabular-nums", prefix && "pl-9", suffix && "pr-12")}
                {...rest}
            />
            {suffix && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-base font-semibold text-muted-foreground">{suffix}</span>}
        </div>
    );
}

/**
 * item = inventory item to edit, or null to create a new product.
 * Only admins open this sheet.
 */
export default function ProductEditSheet({open, onOpenChange, item}) {
    const t = useT();
    const queryClient = useQueryClient();
    const isEdit = !!item;
    const fileRef = useRef(null);

    const [form, setForm] = useState(emptyForm);
    const [photo, setPhoto] = useState(null); // File chosen now
    const [errors, setErrors] = useState({});
    const [confirmDelete, setConfirmDelete] = useState(false);

    // Fill the form each time the sheet opens (reset during render, not in an effect).
    const sheetKey = `${open}|${item?.product_id ?? "new"}`;
    const [prevKey, setPrevKey] = useState(null);
    if (sheetKey !== prevKey) {
        setPrevKey(sheetKey);
        if (open) {
            setErrors({});
            setPhoto(null);
            setForm(item ? {
                name: item.product_name ?? "",
                price: item.price_per_kg != null ? String(item.price_per_kg) : "",
                cost: item.cost_price_per_kg != null ? String(item.cost_price_per_kg) : "",
                minStock: item.min_stock_kg != null ? String(item.min_stock_kg) : "",
                openingStock: "",
                unit: item.unit || "kg",
            } : emptyForm);
        }
    }

    const previewUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : imageUrl(item?.image)), [photo, item]);
    useEffect(() => () => {
        if (photo && previewUrl) URL.revokeObjectURL(previewUrl);
    }, [photo, previewUrl]);

    const set = (key) => (value) => setForm((f) => ({...f, [key]: value}));

    const {activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    const refresh = () => {
        queryClient.invalidateQueries({queryKey: [tenantId, "inventory-items"]});
        queryClient.invalidateQueries({queryKey: [tenantId, "inventory-summary"]});
        queryClient.invalidateQueries({queryKey: [tenantId, "products"]});
    };

    const save = useMutation({
        mutationFn: async () => {
            const fd = new FormData();
            fd.append("name", form.name.trim());
            fd.append("price", form.price);
            fd.append("cost_price_per_kg", form.cost);
            fd.append("unit", form.unit || "kg");
            if (photo) fd.append("image", photo);

            const minStock = form.minStock === "" ? 0 : Number(form.minStock);

            if (isEdit) {
                const changed =
                    form.name.trim() !== (item.product_name ?? "") ||
                    Number(form.price) !== Number(item.price_per_kg) ||
                    Number(form.cost) !== Number(item.cost_price_per_kg ?? NaN) ||
                    (form.unit || "kg") !== (item.unit || "kg") ||
                    !!photo;
                if (changed) await updateProduct(null, item.product_id, fd);
                if (minStock !== Number(item.min_stock_kg || 0)) {
                    await updateMinStock(item.product_id, {min_stock_kg: minStock});
                }
                return;
            }

            const res = await createProduct(null, fd);
            const id = res?.product?.id;
            if (id && minStock > 0) await updateMinStock(id, {min_stock_kg: minStock});
            if (id && Number(form.openingStock) > 0) {
                await addInventoryTransaction({product_id: id, action: "add", quantity_kg: Number(form.openingStock), notes: "Opening stock"});
            }
        },
        onSuccess: () => {
            haptic("success"), toast.success(isEdit ? t("productForm.saved") : t("productForm.added"));
            onOpenChange(false);
        },
        onError: (err) => { haptic("error"); toast.error(err?.message || t("productForm.failed")); },
        onSettled: refresh,
    });

    const remove = useMutation({
        mutationFn: () => deleteProduct(null, item.product_id),
        onSuccess: () => {
            haptic("success"), toast.success(t("productForm.deleted"));
            setConfirmDelete(false);
            onOpenChange(false);
        },
        onError: (err) => { haptic("error"); toast.error(err?.message || t("productForm.failed")); },
        onSettled: refresh,
    });

    const validate = () => {
        const e = {};
        if (form.name.trim().length < 2) e.name = t("productForm.nameRequired");
        if (!(Number(form.price) > 0)) e.price = t("productForm.priceRequired");
        if (form.cost === "") e.cost = t("productForm.costRequired");
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const onSubmit = (e) => {
        e.preventDefault();
        if (validate()) save.mutate();
    };

    return (
        <>
            <ResponsiveModal
                open={open}
                onOpenChange={onOpenChange}
                title={isEdit ? t("productForm.editTitle") : t("productForm.newTitle")}
                footer={
                    <Button type="submit" form="product-form" disabled={save.isPending}
                            className="h-14 w-full rounded-xl bg-blue-600 text-lg font-bold text-white hover:bg-blue-700">
                        {save.isPending ? t("common.saving") : t("common.save")}
                    </Button>
                }
            >
                <form id="product-form" onSubmit={onSubmit} className="space-y-5 pb-2" noValidate>
                    {/* Photo: tap opens camera / gallery on the phone */}
                    <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="flex w-full items-center gap-4 rounded-2xl border-2 border-dashed border-input p-3 text-left transition-colors hover:border-blue-400"
                    >
                        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={previewUrl || FALLBACK_IMAGE} alt="" className="h-full w-full object-cover"/>
                        </div>
                        <div className="min-w-0">
                            <p className="text-base font-semibold">{t("productForm.photo")}</p>
                            <p className="text-sm text-muted-foreground">{t("productForm.photoHint")}</p>
                        </div>
                    </button>
                    <input
                        ref={fileRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) setPhoto(f);
                            e.target.value = "";
                        }}
                    />

                    <Field label={t("productForm.name")} error={errors.name}>
                        <input
                            type="text"
                            value={form.name}
                            onChange={(e) => set("name")(e.target.value)}
                            placeholder={t("productForm.namePlaceholder")}
                            autoCapitalize="words"
                            className={inputClass(errors.name)}
                        />
                    </Field>

                    <Field label={t("productForm.unit")}>
                        <UnitPicker value={form.unit} onChange={set("unit")}/>
                    </Field>

                    <div className="grid grid-cols-1 gap-5 min-[420px]:grid-cols-2">
                        <Field label={t("productForm.price", {unit: form.unit})} error={errors.price}>
                            <NumberInput value={form.price} onChange={set("price")} error={errors.price} prefix="₹" placeholder="200"/>
                        </Field>
                        <Field label={t("productForm.cost", {unit: form.unit})} error={errors.cost}>
                            <NumberInput value={form.cost} onChange={set("cost")} error={errors.cost} prefix="₹" placeholder="150"/>
                        </Field>
                    </div>

                    <div className="grid grid-cols-1 gap-5 min-[420px]:grid-cols-2">
                        <Field label={t("productForm.minStock", {unit: form.unit})}>
                            <NumberInput value={form.minStock} onChange={set("minStock")} suffix={t("common.kg", {unit: form.unit})} placeholder="10"/>
                        </Field>
                        {!isEdit && (
                            <Field label={t("productForm.openingStock", {unit: form.unit})}>
                                <NumberInput value={form.openingStock} onChange={set("openingStock")} suffix={t("common.kg", {unit: form.unit})} placeholder="0"/>
                            </Field>
                        )}
                    </div>

                    {isEdit && (
                        <button
                            type="button"
                            onClick={() => setConfirmDelete(true)}
                            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-semibold text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30"
                        >
                            <Trash2 className="h-5 w-5"/> {t("productForm.delete")}
                        </button>
                    )}
                </form>
            </ResponsiveModal>

            {isEdit && (
                <ConfirmationDialog
                    open={confirmDelete}
                    onOpenChange={setConfirmDelete}
                    onConfirm={(e) => {
                        e?.preventDefault?.();
                        remove.mutate();
                    }}
                    isPending={remove.isPending}
                    title={t("productForm.deleteTitle")}
                    description={t("productForm.deleteText", {name: item.product_name})}
                    confirmText={t("productForm.deleteConfirm")}
                    cancelText={t("common.cancel")}
                />
            )}
        </>
    );
}
