"use client";

import Link from "next/link";
import {Skeleton} from "@/components/ui/skeleton";
import {FadeInItem} from "@/components/motion";
import {Dot, InsetList, ListRow, SectionLabel} from "@/components/premium";
import {useT} from "@/lib/i18n";
import {formatDate, normStatus} from "@/lib/format";
import {formatRupees} from "@/lib/stock";

function orderTone(o) {
    const os = normStatus(o.order_status);
    if (os === "CANCELLED") return "gray";
    if (os === "PENDING" || os === "PARTIAL") return "amber";
    return Number(o.balance_due) > 0 ? "red" : "green";
}

export default function DashboardOrdersSection({
    title,
    href,
    items,
    loading,
    isError,
    lang,
    index = 8,
}) {
    const t = useT();
    const statusWord = (o) => {
        const os = normStatus(o.order_status);
        return os === "FULFILLED" ? t(`status.payment.${normStatus(o.payment_status)}`) : t(`status.order.${os}`);
    };

    return (
        <FadeInItem index={index}>
            <SectionLabel
                action={
                    <Link href={href} className="text-[15px] font-medium text-blue-600 dark:text-blue-400">
                        {t("home.seeAll")}
                    </Link>
                }
            >
                {title}
            </SectionLabel>
            {isError ? (
                <InsetList><p className="px-4 py-6 text-center text-[15px] text-red-600">{t("home.loadError")}</p></InsetList>
            ) : loading ? (
                <Skeleton className="h-56 rounded-[22px]"/>
            ) : items.length === 0 ? (
                <InsetList><p className="px-4 py-6 text-center text-[15px] text-muted-foreground">{t("orders.empty")}</p></InsetList>
            ) : (
                <InsetList>
                    {items.map((o) => (
                        <ListRow
                            key={o.id}
                            href={`/orders/${o.id}`}
                            title={o.customer_name}
                            subtitle={
                                <span className="flex items-center gap-1.5">
                                    <Dot tone={orderTone(o)}/>
                                    <span className="truncate">{statusWord(o)} · {formatDate(o.created_at, lang)}</span>
                                </span>
                            }
                            value={formatRupees(o.total_amount)}
                            valueCaption={
                                Number(o.balance_due) > 0 && normStatus(o.order_status) !== "CANCELLED"
                                    ? t("orders.due", {amount: formatRupees(o.balance_due)})
                                    : null
                            }
                        />
                    ))}
                </InsetList>
            )}
        </FadeInItem>
    );
}
