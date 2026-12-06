import {useQuery} from "@tanstack/react-query";
import {getInventory} from "@/lib/inventory";

/**
 * All products with stock, price and status in one list.
 * Search/filter happen on the phone (instant, no request per key press).
 */
export const useInventoryItems = () => {
    return useQuery({
        queryKey: ["inventory-items"],
        queryFn: () => getInventory(),
        staleTime: 30 * 1000,
    });
};
