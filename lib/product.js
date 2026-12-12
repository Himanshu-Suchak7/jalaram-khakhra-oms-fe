import {API_BASE_URL, authenticatedFetch} from "@/lib/api";

// FastAPI sends errors as {detail: "..."} or {detail: {message: "..."}}.
async function errorMessage(response, fallback) {
    try {
        const data = await response.json();
        const detail = data?.detail ?? data;
        if (typeof detail === "string") return detail;
        if (Array.isArray(detail)) return detail[0]?.msg || fallback;
        return detail?.message || data?.message || fallback;
    } catch {
        return fallback;
    }
}

export async function getProducts() {
    const response = await authenticatedFetch(`${API_BASE_URL}/products/`, {
        method: "GET",
    });

    if (!response.ok) {
        throw new Error("Failed to fetch products");
    }

    return response.json();
}

export async function getUnits() {
    const response = await authenticatedFetch(`${API_BASE_URL}/products/units`, {method: "GET"});
    if (!response.ok) throw new Error(await errorMessage(response, "Failed to load units"));
    return response.json();
}

export async function addUnit(name) {
    const response = await authenticatedFetch(`${API_BASE_URL}/products/units`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({name}),
    });
    if (!response.ok) throw new Error(await errorMessage(response, "Failed to add unit"));
    return response.json();
}

export async function createProduct(accessToken, formData) {
    const response = await authenticatedFetch(`${API_BASE_URL}/products/`, {
        method: "POST",
        body: formData,
    });

    if (!response.ok) {
        throw new Error(await errorMessage(response, "Failed to create product"));
    }

    return response.json();
}

export async function updateProduct(accessToken, productId, formData) {
    const response = await authenticatedFetch(`${API_BASE_URL}/products/${productId}`, {
        method: "PATCH",
        body: formData,
    });

    if (!response.ok) {
        throw new Error(await errorMessage(response, "Failed to update product"));
    }

    return response.json();
}

export async function deleteProduct(accessToken, productId) {
    const response = await authenticatedFetch(`${API_BASE_URL}/products/${productId}`, {
        method: "DELETE",
    });

    if (!response.ok) {
        throw new Error(await errorMessage(response, "Failed to delete product"));
    }

    return true;
}

export async function updateMinStock(productId, data) {
    const response = await authenticatedFetch(`${API_BASE_URL}/products/${productId}/min-stock`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    })
    if (!response.ok) {
        throw new Error(await errorMessage(response, "Failed to update minimum stock"));
    }
    return response.json();
}