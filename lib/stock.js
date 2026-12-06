// Helpers shared by the Products page and stock sheets.

export function stockStatus(stockKg, minStockKg) {
    const stock = Number(stockKg || 0);
    if (stock <= 0) return "OUT_OF_STOCK";
    if (stock <= Number(minStockKg || 0)) return "LOW_STOCK";
    return "OK";
}

/** 12.5 -> "12.5", 12 -> "12", 12.345 -> "12.35" (Indian digit grouping). */
export function formatKg(value) {
    const n = Number(value || 0);
    return n.toLocaleString("en-IN", {maximumFractionDigits: 2});
}

export function formatRupees(value) {
    const n = Number(value || 0);
    return `₹${n.toLocaleString("en-IN", {maximumFractionDigits: 2})}`;
}

/** Round to 2 decimals so 0.1 + 0.2 style float noise never reaches the API. */
export function round2(n) {
    return Math.round(Number(n) * 100) / 100;
}
