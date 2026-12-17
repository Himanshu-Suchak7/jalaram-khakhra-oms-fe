import {API_BASE_URL, authenticatedFetch} from "@/lib/api";

export async function listTenants() {
    const res = await authenticatedFetch(`${API_BASE_URL}/admin/tenants/`);
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Failed to load tenants");
    }
    return res.json();
}

export async function createTenant(payload) {
    const hasFile = payload?.logo instanceof File;
    let body;
    let headers;
    if (hasFile) {
        const fd = new FormData();
        fd.append("name", payload.name);
        if (payload.slug) fd.append("slug", payload.slug);
        fd.append("whatsapp_enabled", String(Boolean(payload.whatsapp_enabled)));
        if (payload.admin_phone_number) fd.append("admin_phone_number", payload.admin_phone_number);
        if (payload.admin_name) fd.append("admin_name", payload.admin_name);
        if (payload.admin_password) fd.append("admin_password", payload.admin_password);
        fd.append("logo", payload.logo);
        body = fd;
    } else {
        headers = {"Content-Type": "application/json"};
        const {logo: _unused, ...jsonPayload} = payload || {};
        body = JSON.stringify(jsonPayload);
    }

    const res = await authenticatedFetch(`${API_BASE_URL}/admin/tenants/`, {
        method: "POST",
        headers,
        body,
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Failed to create tenant");
    }
    return res.json();
}

export async function updateTenant(tenantId, payload) {
    const hasFile = payload?.logo instanceof File;
    let body;
    let headers;
    if (hasFile) {
        const fd = new FormData();
        if (payload.name !== undefined) fd.append("name", payload.name);
        if (payload.slug !== undefined) fd.append("slug", payload.slug);
        if (payload.is_active !== undefined) fd.append("is_active", String(payload.is_active));
        if (payload.whatsapp_enabled !== undefined) fd.append("whatsapp_enabled", String(payload.whatsapp_enabled));
        fd.append("logo", payload.logo);
        body = fd;
    } else {
        headers = {"Content-Type": "application/json"};
        body = JSON.stringify(payload);
    }

    const res = await authenticatedFetch(`${API_BASE_URL}/admin/tenants/${tenantId}`, {
        method: "PATCH",
        headers,
        body,
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Failed to update tenant");
    }
    return res.json();
}

export async function listTenantMembers(tenantId) {
    const res = await authenticatedFetch(`${API_BASE_URL}/admin/tenants/${tenantId}/members`);
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Failed to load members");
    }
    return res.json();
}

export async function addTenantMember(tenantId, payload) {
    const res = await authenticatedFetch(`${API_BASE_URL}/admin/tenants/${tenantId}/members`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Failed to add member");
    }
    return res.json();
}

export async function updateTenantMember(tenantId, userId, payload) {
    const res = await authenticatedFetch(`${API_BASE_URL}/admin/tenants/${tenantId}/members/${userId}`, {
        method: "PATCH",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(payload),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Failed to update member");
    }
    return res.json();
}

export async function removeTenantMember(tenantId, userId) {
    const res = await authenticatedFetch(`${API_BASE_URL}/admin/tenants/${tenantId}/members/${userId}`, {
        method: "DELETE",
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Failed to remove member");
    }
    return res.json();
}

export async function listAuditLogs(tenantId = null) {
    const url = new URL(`${API_BASE_URL}/admin/tenants/audit-logs`);
    if (tenantId) url.searchParams.set("tenant_id", tenantId);
    const res = await authenticatedFetch(url.toString());
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Failed to load audit logs");
    }
    return res.json();
}
