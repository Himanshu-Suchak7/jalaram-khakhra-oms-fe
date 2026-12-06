"use client";

import {useState} from "react";
import {Trash2} from "@/components/icons";
import {toast} from "sonner";
import {haptic} from "@/lib/haptics";
import ResponsiveModal from "@/components/shared/ResponsiveModal";
import ConfirmationDialog from "@/components/shared/ConfirmationDialog";
import {Button} from "@/components/ui/button";
import {cn} from "@/lib/utils";
import {useT} from "@/lib/i18n";
import {useDeleteCustomer, useSaveCustomer} from "@/hooks/useOrders";

const empty = {name: "", phone_number: "", city: "", address: ""};

const inputClass = (error) => cn(
    "h-14 w-full rounded-xl border-2 bg-background px-4 text-lg font-medium outline-none transition-colors focus:border-blue-500",
    error ? "border-red-500" : "border-input"
);

function Field({label, optional, error, children}) {
    const t = useT();
    return (
        <div className="space-y-1.5">
            <label className="block text-base font-semibold">
                {label} {optional && <span className="font-normal text-muted-foreground">{t("customerForm.optional")}</span>}
            </label>
            {children}
            {error && <p className="text-sm font-semibold text-red-600 dark:text-red-400">{error}</p>}
        </div>
    );
}

/**
 * customer: normalized customer to edit, or null to add.
 * onSaved(customer) gets the saved customer ({id, name, phone_number, ...}).
 * canDelete: show "Delete this customer" (admins).
 */
export default function CustomerSheet({open, onOpenChange, customer, onSaved, onDeleted, canDelete = false}) {
    const t = useT();
    const isEdit = !!customer;
    const save = useSaveCustomer();
    const remove = useDeleteCustomer();
    const [form, setForm] = useState(empty);
    const [errors, setErrors] = useState({});
    const [confirmDelete, setConfirmDelete] = useState(false);

    const key = `${open}|${customer?.id ?? "new"}`;
    const [prevKey, setPrevKey] = useState(null);
    if (key !== prevKey) {
        setPrevKey(key);
        if (open) {
            setErrors({});
            setForm(customer ? {
                name: customer.name || "",
                phone_number: customer.phone_number || "",
                city: customer.city || "",
                address: customer.address || "",
            } : empty);
        }
    }

    const set = (k) => (e) => setForm((f) => ({...f, [k]: e.target.value}));

    const validate = () => {
        const e = {};
        if (form.name.trim().length < 2) e.name = t("customerForm.nameRequired");
        const digits = form.phone_number.replace(/\D/g, "");
        if (digits.length < 10 || digits.length > 13) e.phone_number = t("customerForm.phoneRequired");
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const submit = (e) => {
        e.preventDefault();
        if (!validate()) return;
        const values = {
            name: form.name.trim(),
            phone_number: form.phone_number.replace(/\D/g, ""),
            city: form.city.trim(),
            address: form.address.trim(),
        };
        save.mutate({id: customer?.id, values}, {
            onSuccess: (res) => {
                haptic("success"), toast.success(isEdit ? t("customerForm.saved") : t("customerForm.added"));
                const c = res?.customer || {};
                onSaved?.({
                    id: c.id ?? customer?.id,
                    name: c.customer_name ?? values.name,
                    phone_number: c.customer_phone_number ?? values.phone_number,
                    city: c.customer_city ?? values.city,
                    address: c.customer_address ?? values.address,
                });
                onOpenChange(false);
            },
            onError: (err) => { haptic("error"); toast.error(err?.message || t("customerForm.failed")); },
        });
    };

    return (
        <>
            <ResponsiveModal
                open={open}
                onOpenChange={onOpenChange}
                title={isEdit ? t("customerForm.editTitle") : t("customerForm.newTitle")}
                footer={
                    <Button type="submit" form="customer-form" disabled={save.isPending}
                            className="h-14 w-full rounded-xl bg-blue-600 text-lg font-bold text-white hover:bg-blue-700">
                        {save.isPending ? t("common.saving") : t("common.save")}
                    </Button>
                }
            >
                <form id="customer-form" onSubmit={submit} noValidate className="space-y-5 pb-2">
                    <Field label={t("customerForm.name")} error={errors.name}>
                        <input value={form.name} onChange={set("name")} autoCapitalize="words"
                               placeholder={t("customerForm.namePlaceholder")} className={inputClass(errors.name)}/>
                    </Field>
                    <Field label={t("customerForm.phone")} error={errors.phone_number}>
                        <input value={form.phone_number} onChange={set("phone_number")} type="tel" inputMode="tel"
                               autoComplete="tel" placeholder="98765 43210" className={cn(inputClass(errors.phone_number), "tabular-nums")}/>
                    </Field>
                    <Field label={t("customerForm.city")} optional>
                        <input value={form.city} onChange={set("city")} autoCapitalize="words" className={inputClass()}/>
                    </Field>
                    <Field label={t("customerForm.address")} optional>
                        <textarea value={form.address} onChange={set("address")} rows={2}
                                  className={cn(inputClass(), "h-auto min-h-20 py-3")}/>
                    </Field>

                    {isEdit && canDelete && (
                        <button
                            type="button"
                            onClick={() => setConfirmDelete(true)}
                            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-semibold text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30"
                        >
                            <Trash2 className="h-5 w-5"/> {t("customerForm.delete")}
                        </button>
                    )}
                </form>
            </ResponsiveModal>

            {isEdit && canDelete && (
                <ConfirmationDialog
                    open={confirmDelete}
                    onOpenChange={setConfirmDelete}
                    title={t("customerForm.deleteTitle")}
                    description={t("customerForm.deleteText", {name: customer.name})}
                    confirmText={t("productForm.deleteConfirm")}
                    cancelText={t("common.cancel")}
                    onConfirm={() => remove.mutate({id: customer.id}, {
                        onSuccess: () => {
                            haptic("success"), toast.success(t("customerForm.deleted"));
                            onOpenChange(false);
                            onDeleted?.();
                        },
                        onError: (err) => { haptic("error"); toast.error(err?.message || t("customerForm.failed")); },
                    })}
                />
            )}
        </>
    );
}
