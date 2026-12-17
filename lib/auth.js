import {clearSavedQueryCache} from "@/lib/query-cache";
import {API_BASE_URL, getAccessToken, setStoredAccessToken} from "@/lib/api";

export async function login(phone_number, password, tenant_id = null) {
    const body = {phone_number, password};
    if (tenant_id) body.tenant_id = tenant_id;

    const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(body),
    });
    if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error.detail || "Login failed");
    }
    const data = await res.json();
    setStoredAccessToken(data.access_token);
    return data;
}

export async function switchWorkspace(tenant_id) {
    const token = getAccessToken();
    const res = await fetch(`${API_BASE_URL}/auth/switch-tenant`, {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...(token ? {Authorization: `Bearer ${token}`} : {}),
        },
        body: JSON.stringify({tenant_id}),
    });
    if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error.detail || "Failed to switch workspace");
    }
    const data = await res.json();
    setStoredAccessToken(data.access_token);
    return data;
}

export async function logout() {
    const token = getAccessToken();
    await fetch(`${API_BASE_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
        headers: token ? {Authorization: `Bearer ${token}`} : {},
    }).catch(() => {});
    setStoredAccessToken(null);
    clearSavedQueryCache();
}

export async function logoutAll() {
    const token = getAccessToken();
    await fetch(`${API_BASE_URL}/auth/logout-all`, {
        method: "POST",
        credentials: "include",
        headers: token ? {Authorization: `Bearer ${token}`} : {},
    }).catch(() => {});
    setStoredAccessToken(null);
    clearSavedQueryCache();
}

export async function refreshToken() {
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
    });

    if (!res.ok) {
        setStoredAccessToken(null);
        throw new Error("Refresh token expired");
    }

    const data = await res.json();
    setStoredAccessToken(data.access_token);
    return data;
}
