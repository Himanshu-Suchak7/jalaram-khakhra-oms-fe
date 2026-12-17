import { API_BASE_URL, authenticatedFetch } from "@/lib/api";

async function ensureOk(response) {
    if (response.ok) return;
    let payload = null;
    try {
        payload = await response.json();
    } catch {
        // ignore
    }
    const detail = payload?.detail ?? payload;
    throw new Error(detail?.message || detail?.detail || "Failed to fetch sales data");
}

function withDates(path, params = {}) {
    const url = new URL(`${API_BASE_URL}${path}`);
    if (params.from_date) url.searchParams.append("from_date", params.from_date);
    if (params.to_date) url.searchParams.append("to_date", params.to_date);
    return url.toString();
}

export async function getSalesSummary(params = {}) {
    const res = await authenticatedFetch(withDates("/sales/summary", params), { method: "GET" });
    await ensureOk(res);
    return res.json();
}

export async function getSalesProducts(params = {}) {
    const res = await authenticatedFetch(withDates("/sales/products", params), { method: "GET" });
    await ensureOk(res);
    return res.json();
}

export async function getSalesOrders(params = {}) {
    const res = await authenticatedFetch(withDates("/sales/orders", params), { method: "GET" });
    await ensureOk(res);
    return res.json();
}
