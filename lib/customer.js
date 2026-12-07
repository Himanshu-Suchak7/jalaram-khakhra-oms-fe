import {API_BASE_URL, authenticatedFetch} from "@/lib/api";

function extractErrorMessage(errorData) {
    if (!errorData) return null;
    if (typeof errorData.detail === "string") return errorData.detail;
    if (Array.isArray(errorData.detail) && errorData.detail.length > 0) {
        return errorData.detail[0]?.msg || null;
    }
    return errorData.message || null;
}

export async function getCustomers() {
    const response = await authenticatedFetch(`${API_BASE_URL}/customers/`, {
        method: "GET",
    });
    if (!response.ok) {
        throw new Error("Failed to fetch customers");
    }

    const data = await response.json();
    const customers = Array.isArray(data) ? data : (data.customers || []);
    return customers.map(normalizeCustomer);
}

function normalizeCustomer(customer) {
    return {
        id: customer.id,
        name: customer.customer_name ?? customer.name ?? "",
        phone_number: customer.customer_phone_number ?? customer.phone_number ?? customer.phone ?? "",
        address: customer.customer_address ?? customer.address ?? "",
        city: customer.customer_city ?? customer.city ?? "",
        status: customer.is_active === false ? "INACTIVE" : "ACTIVE",
        // Khata (ledger) totals; cancelled orders excluded.
        orders_count: customer.orders_count ?? 0,
        pending_orders: customer.pending_orders ?? 0,
        total_billed: customer.total_billed ?? 0,
        total_paid: customer.total_paid ?? 0,
        balance_due: customer.balance_due ?? 0,
        last_order_at: customer.last_order_at ?? null,
        // Catalogues sent to this number from the shop WhatsApp, newest first (detail only).
        catalogue_sent: customer.catalogue_sent ?? [],
    };
}

export async function getCustomer(customerId) {
    const response = await authenticatedFetch(`${API_BASE_URL}/customers/${customerId}`);
    if (!response.ok) {
        let message = "Failed to fetch customer";
        try { message = extractErrorMessage(await response.json()) || message; } catch { /* ignore */ }
        throw new Error(message);
    }
    return normalizeCustomer(await response.json());
}

export async function createCustomer(accessToken, values) {
    const payload = {
        customer_name: values.name,
        customer_phone_number: values.phone_number,
        customer_address: values.address || null,
        customer_city: values.city || null,
    };
    const response = await authenticatedFetch(`${API_BASE_URL}/customers/`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(extractErrorMessage(errorData) || "Failed to create customer");
    }

    return response.json();
}

export async function updateCustomer(accessToken, values, customerId) {
    const payload = {
        customer_name: values.name,
        customer_phone_number: values.phone_number,
        customer_address: values.address,
        customer_city: values.city,
    };
    const response = await authenticatedFetch(`${API_BASE_URL}/customers/${customerId}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(extractErrorMessage(errorData) || "Failed to update customer");
    }
    return response.json();
}

export async function deleteCustomer(accessToken, customerId) {
    const response = await authenticatedFetch(`${API_BASE_URL}/customers/${customerId}`, {
        method: "DELETE",
    });
    if (!response.ok) {
        let message = "Failed to delete customer";
        try { message = extractErrorMessage(await response.json()) || message; } catch { /* ignore */ }
        throw new Error(message);
    }
    return true;
}
