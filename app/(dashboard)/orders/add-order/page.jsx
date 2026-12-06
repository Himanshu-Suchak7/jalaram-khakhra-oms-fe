'use client'

import {Suspense} from "react";
import {useSearchParams} from "next/navigation";
import OrderForm from "@/app/(dashboard)/orders/_components/OrderForm";
import {useT} from "@/lib/i18n";

function AddOrderInner() {
    const t = useT();
    const params = useSearchParams();
    return (
        <div className="mx-auto max-w-5xl space-y-4">
            <h1 className="text-2xl font-bold sm:text-3xl lg:text-4xl">{t("newOrder.title")}</h1>
            <OrderForm mode="add" initialCustomerId={params.get("customer")}/>
        </div>
    );
}

export default function AddOrder() {
    return (
        <Suspense fallback={null}>
            <AddOrderInner/>
        </Suspense>
    );
}
