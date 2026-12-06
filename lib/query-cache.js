/**
 * The app keeps its last data (orders, customers, products...) on the phone so it opens
 * instantly and refreshes in the background. This is the localStorage key; it is wiped
 * on logout so the next person never sees someone else's data.
 */
export const QUERY_CACHE_KEY = "oms_query_cache_v1";

// Only plain JSON data. Never PDFs (Blob) or live WhatsApp status.
const PERSIST = new Set([
    "orders", "order", "customers", "customer", "inventory-items", "invoice",
    "dashboard", "profit-summary", "profit-products", "profit-orders", "business",
]);

export function shouldPersistQuery(query) {
    const [root, , extra] = query.queryKey;
    if (!PERSIST.has(root)) return false;
    if (root === "invoice" && extra === "pdf") return false;
    return query.state.status === "success";
}

export function clearSavedQueryCache() {
    try {
        localStorage.removeItem(QUERY_CACHE_KEY);
    } catch { /* private mode */ }
}
