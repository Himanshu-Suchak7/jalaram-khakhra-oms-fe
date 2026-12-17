import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "sonner";
import {useAuth} from "@/lib/auth-context";
import {connectWhatsApp, getWhatsAppStatus, logoutWhatsApp, pairWhatsApp, sendBillOnWhatsApp, sendCatalogueOnWhatsApp} from "@/lib/whatsapp";
import {haptic} from "@/lib/haptics";

const BUSY = new Set(["qr", "connecting"]);

export const useWhatsAppStatus = ({enabled = true} = {}) => {
    const {activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    return useQuery({
        queryKey: [tenantId, "whatsapp-status"],
        queryFn: getWhatsAppStatus,
        enabled: enabled && !!tenantId,
        staleTime: 10 * 1000,
        refetchInterval: (q) => (BUSY.has(q.state.data?.state) ? 2000 : 60 * 1000),
    });
};

const useWaMutation = (fn, onDone) => {
    const qc = useQueryClient();
    const {activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    return useMutation({
        mutationFn: fn,
        onSuccess: (data) => {
            qc.invalidateQueries({queryKey: [tenantId, "whatsapp-status"]});
            onDone?.(data);
        },
        onError: (e) => { haptic("error"); toast.error(e.message); },
    });
};

export const useConnectWhatsApp = () => useWaMutation(connectWhatsApp);
export const usePairWhatsApp = () => useWaMutation(pairWhatsApp);
export const useLogoutWhatsApp = () => useWaMutation(logoutWhatsApp);

export const useSendBill = (orderId) => {
    const qc = useQueryClient();
    const {activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    return useMutation({
        mutationFn: (caption) => sendBillOnWhatsApp(orderId, caption),
        onSuccess: () => {
            haptic("success");
            qc.invalidateQueries({queryKey: [tenantId, "order", orderId]});
        },
        onError: () => {
            haptic("error");
            qc.invalidateQueries({queryKey: [tenantId, "order", orderId]});
            qc.invalidateQueries({queryKey: [tenantId, "whatsapp-status"]});
        },
    });
};

export const useSendCatalogue = () => {
    const qc = useQueryClient();
    const {activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    return useMutation({
        mutationFn: (phone) => sendCatalogueOnWhatsApp(phone),
        onSuccess: () => {
            haptic("success");
            qc.invalidateQueries({queryKey: [tenantId, "customer"]});
        },
        onError: () => {
            haptic("error");
            qc.invalidateQueries({queryKey: [tenantId, "whatsapp-status"]});
        },
    });
};
