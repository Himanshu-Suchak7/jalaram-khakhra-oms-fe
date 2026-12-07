import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {toast} from "sonner";
import {connectWhatsApp, getWhatsAppStatus, logoutWhatsApp, pairWhatsApp, sendBillOnWhatsApp, sendCatalogueOnWhatsApp} from "@/lib/whatsapp";
import {haptic} from "@/lib/haptics";

const BUSY = new Set(["qr", "connecting"]);

/** Shop WhatsApp status. Checks every 2s while linking, otherwise every minute. */
export const useWhatsAppStatus = ({enabled = true} = {}) => useQuery({
    queryKey: ["whatsapp-status"],
    queryFn: getWhatsAppStatus,
    enabled,
    staleTime: 10 * 1000,
    refetchInterval: (q) => (BUSY.has(q.state.data?.state) ? 2000 : 60 * 1000),
});

const useWaMutation = (fn, onDone) => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: fn,
        onSuccess: (data) => {
            qc.invalidateQueries({queryKey: ["whatsapp-status"]});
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
    return useMutation({
        mutationFn: (caption) => sendBillOnWhatsApp(orderId, caption),
        onSuccess: () => {
            haptic("success");
            qc.invalidateQueries({queryKey: ["order", orderId]});
        },
        onError: () => {
            haptic("error");
            qc.invalidateQueries({queryKey: ["order", orderId]});
            qc.invalidateQueries({queryKey: ["whatsapp-status"]});
        },
    });
};

/** Send the catalogue from the shop number. Khata pages refresh to show "Catalogue sent". */
export const useSendCatalogue = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (phone) => sendCatalogueOnWhatsApp(phone),
        onSuccess: () => {
            haptic("success");
            qc.invalidateQueries({queryKey: ["customer"]});
        },
        onError: () => {
            haptic("error");
            qc.invalidateQueries({queryKey: ["whatsapp-status"]});
        },
    });
};
