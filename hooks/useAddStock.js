import {useMutation, useQueryClient} from "@tanstack/react-query";
import {toast} from "sonner";
import {useAuth} from "@/lib/auth-context";
import {haptic} from "@/lib/haptics";
import {addInventoryTransaction} from "@/lib/inventory";
import {round2, stockStatus, formatKg} from "@/lib/stock";
import {useT} from "@/lib/i18n";

export const useAddStock = () => {
    const queryClient = useQueryClient();
    const {activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    const t = useT();

    return useMutation({
        mutationFn: ({product_id, action, quantity_kg}) =>
            addInventoryTransaction({product_id, action, quantity_kg}),

        onMutate: async ({product_id, action, quantity_kg}) => {
            await queryClient.cancelQueries({queryKey: [tenantId, "inventory-items"]});
            const previous = queryClient.getQueriesData({queryKey: [tenantId, "inventory-items"]});
            const delta = action === "deduct" ? -Number(quantity_kg) : Number(quantity_kg);

            queryClient.setQueriesData({queryKey: [tenantId, "inventory-items"]}, (old) => {
                if (!old?.data) return old;
                return {
                    ...old,
                    data: old.data.map((item) => {
                        if (item.product_id !== product_id) return item;
                        const stock_kg = round2(Number(item.stock_kg || 0) + delta);
                        return {...item, stock_kg, status: stockStatus(stock_kg, item.min_stock_kg)};
                    }),
                };
            });
            return {previous};
        },

        onError: (error, _vars, context) => {
            context?.previous?.forEach(([key, data]) => queryClient.setQueryData(key, data));
            haptic("error"), toast.error(error?.message || t("stock.failed"));
        },

        onSuccess: (_data, {action, quantity_kg, product_name}) => {
            const vars = {qty: formatKg(quantity_kg), name: product_name || ""};
            haptic("success"), toast.success(action === "deduct" ? t("stock.removed", vars) : t("stock.added", vars));
        },

        onSettled: () => {
            queryClient.invalidateQueries({queryKey: [tenantId, "inventory-items"]});
            queryClient.invalidateQueries({queryKey: [tenantId, "inventory-summary"]});
        },
    });
};
