import {useQuery} from "@tanstack/react-query";
import {useAuth} from "@/lib/auth-context";
import {getInventory} from "@/lib/inventory";

export const useInventoryItems = () => {
    const {activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    return useQuery({
        queryKey: [tenantId, "inventory-items"],
        queryFn: () => getInventory(),
        enabled: !!tenantId,
        staleTime: 30 * 1000,
    });
};
