"use client";

import {useState} from "react";
import DeliverySheet from "@/components/orders/DeliverySheet";
import PaymentSheet from "@/components/orders/PaymentSheet";

/**
 * Shared "Delivered" (full or part) + "Receive ₹" behaviour for any list of OrderCards.
 * Usage: const qa = useOrderQuickActions(); <OrderCard onDeliver={qa.deliver} onReceive={qa.receive}/> {qa.dialogs}
 * `order` needs {id, order_number, customer_name, balance_due}.
 */
export function useOrderQuickActions() {
    const [deliverOrder, setDeliverOrder] = useState(null);
    const [deliverOpen, setDeliverOpen] = useState(false);
    const [payOrder, setPayOrder] = useState(null);
    const [payOpen, setPayOpen] = useState(false);

    const dialogs = (
        <>
            <DeliverySheet open={deliverOpen} onOpenChange={setDeliverOpen} order={deliverOrder}/>
            <PaymentSheet open={payOpen} onOpenChange={setPayOpen} order={payOrder}/>
        </>
    );

    return {
        deliver: (order) => {
            setDeliverOrder(order);
            setDeliverOpen(true);
        },
        receive: (order) => {
            setPayOrder(order);
            setPayOpen(true);
        },
        dialogs,
    };
}
