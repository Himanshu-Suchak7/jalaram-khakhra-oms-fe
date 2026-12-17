import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "sonner";
import {
    deleteDelivery, deleteOrder, deletePayment, getInvoiceData, getOrderDetails, getOrders,
    recordDelivery, recordPayment, updateOrderStatus,
} from "@/lib/orders";
import {createCustomer, deleteCustomer, getCustomer, getCustomers, updateCustomer} from "@/lib/customer";
import {useAuth} from "@/lib/auth-context";
import {useT} from "@/lib/i18n";
import {formatRupees} from "@/lib/stock";
import {haptic} from "@/lib/haptics";

const fail = (e) => { haptic("error"); toast.error(e.message); };

export const useOrders = (params = {}) => {
    const {activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    return useQuery({
        queryKey: [tenantId, "orders", params],
        queryFn: () => getOrders(params),
        enabled: !!tenantId,
        staleTime: 15 * 1000,
    });
};

export const useOrder = (orderId) => {
    const {activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    return useQuery({
        queryKey: [tenantId, "order", orderId],
        queryFn: () => getOrderDetails(orderId),
        enabled: !!tenantId && !!orderId,
    });
};

export const useInvoice = (orderId) => {
    const {activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    return useQuery({
        queryKey: [tenantId, "invoice", orderId],
        queryFn: () => getInvoiceData(orderId),
        enabled: !!tenantId && !!orderId,
    });
};

export const useCustomers = () => {
    const {activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    return useQuery({
        queryKey: [tenantId, "customers"],
        queryFn: getCustomers,
        enabled: !!tenantId,
        staleTime: 30 * 1000,
    });
};

export const useCustomer = (customerId) => {
    const {activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    return useQuery({
        queryKey: [tenantId, "customer", customerId],
        queryFn: () => getCustomer(customerId),
        enabled: !!tenantId && !!customerId,
    });
};

function useRefreshAll() {
    const qc = useQueryClient();
    const {activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    return (orderId) => {
        qc.invalidateQueries({queryKey: [tenantId, "orders"]});
        qc.invalidateQueries({queryKey: [tenantId, "customers"]});
        qc.invalidateQueries({queryKey: [tenantId, "customer"]});
        qc.invalidateQueries({queryKey: [tenantId, "inventory-items"]});
        qc.invalidateQueries({queryKey: [tenantId, "dashboard"]});
        if (orderId) {
            qc.invalidateQueries({queryKey: [tenantId, "order", orderId]});
            qc.invalidateQueries({queryKey: [tenantId, "invoice", orderId]});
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
    const {activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    return useMutation({
        mutationFn: ({id, values}) => (id ? updateCustomer(null, values, id) : createCustomer(null, values)),
        onSettled: (_d, _e, {id}) => {
            qc.invalidateQueries({queryKey: [tenantId, "customers"]});
            if (id) qc.invalidateQueries({queryKey: [tenantId, "customer", id]});
            qc.invalidateQueries({queryKey: [tenantId, "orders"]});
        },
    });
}

export function useDeleteCustomer() {
    const qc = useQueryClient();
    const {activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    return useMutation({
        mutationFn: ({id}) => deleteCustomer(null, id),
        onSettled: () => qc.invalidateQueries({queryKey: [tenantId, "customers"]}),
    });
}
