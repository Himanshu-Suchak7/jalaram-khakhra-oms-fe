"use client";

import {useState} from "react";
import ConfirmationDialog from "@/components/shared/ConfirmationDialog";
import PaymentSheet from "@/components/orders/PaymentSheet";
import {useMarkDelivered} from "@/hooks/useOrders";
import {useT} from "@/lib/i18n";

/**
 * Shared "Delivered" + "Receive ₹" behaviour for any list of OrderCards.
 * Usage: const qa = useOrderQuickActions(); <OrderCard onDeliver={qa.deliver} onReceive={qa.receive}/> {qa.dialogs}
 * `order` needs {id, order_number, customer_name, balance_due}.
 */
export function useOrderQuickActions() {
    const t = useT();
    const markDelivered = useMarkDelivered();
    const [deliverOrder, setDeliverOrder] = useState(null);
    const [payOrder, setPayOrder] = useState(null);
    const [payOpen, setPayOpen] = useState(false);

    const dialogs = (
        <>
            <ConfirmationDialog
                open={!!deliverOrder}
                onOpenChange={(o) => !o && setDeliverOrder(null)}
                variant="success"
                title={t("order.deliverTitle")}
                description={deliverOrder ? `${deliverOrder.customer_name} · ${deliverOrder.order_number}. ${t("order.deliverText")}` : ""}
                confirmText={t("order.deliverConfirm")}
                cancelText={t("common.cancel")}
                onConfirm={() => markDelivered.mutate({orderId: deliverOrder.id})}
            />
            <PaymentSheet open={payOpen} onOpenChange={setPayOpen} order={payOrder}/>
        </>
    );

    return {
        deliver: (order) => setDeliverOrder(order),
        receive: (order) => {
            setPayOrder(order);
            setPayOpen(true);
        },
        dialogs,
    };
}
