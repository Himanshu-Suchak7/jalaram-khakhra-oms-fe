'use client'

import {use} from "react";
import Link from "next/link";
import {ArrowLeft} from "@/components/icons";
import OrderForm from "@/app/(dashboard)/orders/_components/OrderForm";
import {Skeleton} from "@/components/ui/skeleton";
import {useOrder} from "@/hooks/useOrders";
import {useT} from "@/lib/i18n";

export default function EditOrder({params}) {
    const {id} = use(params);
    const t = useT();
    const {data, isLoading, isError} = useOrder(id);

    if (isLoading) {
        return (
            <div className="mx-auto max-w-5xl space-y-4">
                <Skeleton className="h-10 w-1/2"/>
                <Skeleton className="h-24 w-full rounded-2xl"/>
                <Skeleton className="h-64 w-full rounded-2xl"/>
            </div>
        );
    }
    if (isError || !data?.order) {
        return <p className="py-20 text-center text-lg font-bold text-red-600">{t("order.notFound")}</p>;
    }

    return (
        <div className="mx-auto max-w-5xl space-y-4">
            <Link href={`/orders/${id}`} className="inline-flex h-10 items-center gap-1.5 text-base font-semibold text-blue-600 dark:text-blue-400">
                <ArrowLeft className="h-5 w-5"/> {data.order.order_number}
            </Link>
            <h1 className="text-2xl font-bold sm:text-3xl">{t("newOrder.editTitle")}</h1>
            {/* key: fresh form state when the order data changes */}
            <OrderForm key={data.order.id} mode="edit" order={data}/>
        </div>
    );
}
