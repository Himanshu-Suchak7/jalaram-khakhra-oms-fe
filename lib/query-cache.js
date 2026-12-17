/**
 * Persisted TanStack Query cache helper. Keys are prefixed with tenantId ([tenantId, root, ...])
 * so data is isolated per workspace and wiped on logout or workspace switch.
 */
export const QUERY_CACHE_KEY = "oms_query_cache_v2";

const PERSIST = new Set([
    "orders", "order", "customers", "customer", "inventory-items", "invoice",
    "dashboard", "profit-summary", "profit-products", "profit-orders", "business",
]);

export function shouldPersistQuery(query) {
    const key = query.queryKey;
    if (!Array.isArray(key) || key.length === 0) return false;
    // Support [tenantId, root, ...] and legacy [root, ...]
    const hasTenantPrefix = typeof key[0] === "string" && key[0].length === 36 && key[0].includes("-");
    const root = hasTenantPrefix ? key[1] : key[0];
    const extra = hasTenantPrefix ? key[3] : key[2];
    if (!PERSIST.has(root)) return false;
    if (root === "invoice" && extra === "pdf") return false;
    return query.state.status === "success";
}

export function clearSavedQueryCache() {
    try {
        localStorage.removeItem(QUERY_CACHE_KEY);
        localStorage.removeItem("oms_query_cache_v1");
    } catch { /* private mode */ }
}
