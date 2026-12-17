import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "sonner";
import {
    deleteDelivery, deleteOrder, deletePayment, getInvoiceData, getOrderDetails, getOrders,
    recordDelivery, recordPayment, updateOrderStatus,
} from "@/lib/orders";
import {createCustomer, deleteCustomer, getCustomer, getCustomers, updateCustomer} from "@/lib/customer";
import {useT} from "@/lib/i18n";
import {formatRupees} from "@/lib/stock";
import {haptic} from "@/lib/haptics";

const fail = (e) => { haptic("error"); toast.error(e.message); };

// ---------- Queries ----------

/** All orders (newest first). Filtering/search happen on the phone: instant. */
export const useOrders = (params = {}) => useQuery({
    queryKey: ["orders", params],
    queryFn: () => getOrders(params),
    staleTime: 15 * 1000,
});

export const useOrder = (orderId) => useQuery({
    queryKey: ["order", orderId],
    queryFn: () => getOrderDetails(orderId),
    enabled: !!orderId,
});

export const useInvoice = (orderId) => useQuery({
    queryKey: ["invoice", orderId],
    queryFn: () => getInvoiceData(orderId),
    enabled: !!orderId,
});

export const useCustomers = () => useQuery({
    queryKey: ["customers"],
    queryFn: getCustomers,
    staleTime: 30 * 1000,
});

export const useCustomer = (customerId) => useQuery({
    queryKey: ["customer", customerId],
    queryFn: () => getCustomer(customerId),
    enabled: !!customerId,
});

// ---------- Mutations ----------

/** Everything an order change can affect: lists, the order, khata totals, stock, dashboard. */
function useRefreshAll() {
    const qc = useQueryClient();
    return (orderId) => {
        qc.invalidateQueries({queryKey: ["orders"]});
        qc.invalidateQueries({queryKey: ["customers"]});
        qc.invalidateQueries({queryKey: ["customer"]});
        qc.invalidateQueries({queryKey: ["inventory-items"]});
        qc.invalidateQueries({queryKey: ["dashboard"]});
        if (orderId) {
            qc.invalidateQueries({queryKey: ["order", orderId]});
            qc.invalidateQueries({queryKey: ["invoice", orderId]});
        }
    };
}

export function useMarkDelivered() {
    const t = useT();
    const refresh = useRefreshAll();
    return useMutation({
        mutationFn: ({orderId}) => updateOrderStatus(orderId, "FULFILLED"),
        onSuccess: () => { haptic("success"); toast.success(t("order.deliveredToast")); },
        onError: fail,
        onSettled: (_d, _e, {orderId}) => refresh(orderId),
    });
}

export function useCancelOrder() {
    const t = useT();
    const refresh = useRefreshAll();
    return useMutation({
        mutationFn: ({orderId}) => updateOrderStatus(orderId, "CANCELLED"),
        onSuccess: () => { haptic("success"); toast.success(t("order.cancelledToast")); },
        onError: fail,
        onSettled: (_d, _e, {orderId}) => refresh(orderId),
    });
}

export function useDeleteOrder() {
    const t = useT();
    const refresh = useRefreshAll();
    return useMutation({
        mutationFn: ({orderId}) => deleteOrder(orderId),
        onSuccess: () => { haptic("success"); toast.success(t("order.deletedToast")); },
        onError: fail,
        onSettled: () => refresh(),
    });
}

export function useRecordPayment() {
    const t = useT();
    const refresh = useRefreshAll();
    return useMutation({
        mutationFn: ({orderId, amount, note}) => recordPayment(orderId, {amount, note}),
        onSuccess: (data, {amount}) => {
            haptic("success");
            toast.success(data.balance_due > 0
                ? t("payment.toastPartial", {amount: formatRupees(amount), due: formatRupees(data.balance_due)})
                : t("payment.toastFull", {amount: formatRupees(amount)}));
        },
        onError: fail,
        onSettled: (_d, _e, {orderId}) => refresh(orderId),
    });
}

export function useDeletePayment() {
    const t = useT();
    const refresh = useRefreshAll();
    return useMutation({
        mutationFn: ({orderId, paymentId}) => deletePayment(orderId, paymentId),
        onSuccess: () => { haptic("success"); toast.success(t("payment.removedToast")); },
        onError: fail,
        onSettled: (_d, _e, {orderId}) => refresh(orderId),
    });
}

export function useRecordDelivery() {
    const t = useT();
    const refresh = useRefreshAll();
    return useMutation({
        mutationFn: ({orderId, items, note}) => recordDelivery(orderId, {items, note}),
        onSuccess: (data) => {
            haptic("success");
            toast.success(data?.order_status === "FULFILLED" ? t("delivery.toastFull") : t("delivery.toastPartial"));
        },
        onError: fail,
        onSettled: (_d, _e, {orderId}) => refresh(orderId),
    });
}

export function useDeleteDelivery() {
    const t = useT();
    const refresh = useRefreshAll();
    return useMutation({
        mutationFn: ({orderId, deliveryId}) => deleteDelivery(orderId, deliveryId),
        onSuccess: () => { haptic("success"); toast.success(t("delivery.removedToast")); },
        onError: fail,
        onSettled: (_d, _e, {orderId}) => refresh(orderId),
    });
}

export function useSaveCustomer() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({id, values}) => (id ? updateCustomer(null, values, id) : createCustomer(null, values)),
        onSettled: (_d, _e, {id}) => {
            qc.invalidateQueries({queryKey: ["customers"]});
            if (id) qc.invalidateQueries({queryKey: ["customer", id]});
            qc.invalidateQueries({queryKey: ["orders"]});
        },
    });
}

export function useDeleteCustomer() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({id}) => deleteCustomer(null, id),
        onSettled: () => qc.invalidateQueries({queryKey: ["customers"]}),
    });
}
