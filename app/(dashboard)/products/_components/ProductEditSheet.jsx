"use client";

import {useEffect, useMemo, useRef, useState} from "react";
import {Camera, Trash2} from "@/components/icons";
import {useMutation, useQueryClient} from "@tanstack/react-query";
import {toast} from "sonner";
import {haptic} from "@/lib/haptics";
import ResponsiveModal from "@/components/shared/ResponsiveModal";
import ConfirmationDialog from "@/components/shared/ConfirmationDialog";
import {Button} from "@/components/ui/button";
import {cn} from "@/lib/utils";
import {useT} from "@/lib/i18n";
import {createProduct, deleteProduct, updateMinStock, updateProduct} from "@/lib/product";
import {addInventoryTransaction} from "@/lib/inventory";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

function imageUrl(image) {
    if (!image) return null;
    return image.startsWith("http") ? image : `${API_BASE_URL}${image}`;
}

const emptyForm = {name: "", price: "", cost: "", minStock: "", openingStock: ""};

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
            } : emptyForm);
        }
    }

    const previewUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : imageUrl(item?.image)), [photo, item]);
    useEffect(() => () => {
        if (photo && previewUrl) URL.revokeObjectURL(previewUrl);
    }, [photo, previewUrl]);

    const set = (key) => (value) => setForm((f) => ({...f, [key]: value}));

    const refresh = () => {
        queryClient.invalidateQueries({queryKey: ["inventory-items"]});
        queryClient.invalidateQueries({queryKey: ["inventory-summary"]});
        queryClient.invalidateQueries({queryKey: ["products"]});
    };

    const save = useMutation({
        mutationFn: async () => {
            const fd = new FormData();
            fd.append("name", form.name.trim());
            fd.append("price", form.price);
            fd.append("cost_price_per_kg", form.cost);
            if (photo) fd.append("image", photo);

            const minStock = form.minStock === "" ? 0 : Number(form.minStock);

            if (isEdit) {
                const changed =
                    form.name.trim() !== (item.product_name ?? "") ||
                    Number(form.price) !== Number(item.price_per_kg) ||
                    Number(form.cost) !== Number(item.cost_price_per_kg ?? NaN) ||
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
                            {previewUrl
                                // eslint-disable-next-line @next/next/no-img-element
                                ? <img src={previewUrl} alt="" className="h-full w-full object-cover"/>
                                : <Camera className="h-8 w-8 text-muted-foreground"/>}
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

                    <div className="grid grid-cols-1 gap-5 min-[420px]:grid-cols-2">
                        <Field label={t("productForm.price")} error={errors.price}>
                            <NumberInput value={form.price} onChange={set("price")} error={errors.price} prefix="₹" placeholder="200"/>
                        </Field>
                        <Field label={t("productForm.cost")} error={errors.cost}>
                            <NumberInput value={form.cost} onChange={set("cost")} error={errors.cost} prefix="₹" placeholder="150"/>
                        </Field>
                    </div>

                    <div className="grid grid-cols-1 gap-5 min-[420px]:grid-cols-2">
                        <Field label={t("productForm.minStock")}>
                            <NumberInput value={form.minStock} onChange={set("minStock")} suffix={t("common.kg")} placeholder="10"/>
                        </Field>
                        {!isEdit && (
                            <Field label={t("productForm.openingStock")}>
                                <NumberInput value={form.openingStock} onChange={set("openingStock")} suffix={t("common.kg")} placeholder="0"/>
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
