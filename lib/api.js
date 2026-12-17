import {clearSavedQueryCache} from "@/lib/query-cache";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

let memoryAccessToken = null;
let refreshPromise = null;
let switchInProgressPromise = null;
let currentEpoch = 0;
const inflightControllers = new Set();

export function getAccessToken() {
    if (memoryAccessToken) return memoryAccessToken;
    if (typeof window !== "undefined") {
        const stored = sessionStorage.getItem("access_token");
        if (stored) {
            memoryAccessToken = stored;
            return stored;
        }
    }
    return null;
}

export function setStoredAccessToken(token) {
    memoryAccessToken = token || null;
    if (typeof window !== "undefined") {
        if (token) {
            sessionStorage.setItem("access_token", token);
        } else {
            sessionStorage.removeItem("access_token");
        }
        // Clean up any legacy credentials from localStorage.
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
    }
}

export function getWorkspaceEpoch() {
    return currentEpoch;
}

export function abortAllInflightRequests() {
    currentEpoch += 1;
    for (const ctrl of inflightControllers) {
        try {
            ctrl.abort(new DOMException("Workspace switched", "AbortError"));
        } catch {
            // ignore
        }
    }
    inflightControllers.clear();
}

export function setWorkspaceSwitchLock(promise) {
    switchInProgressPromise = promise;
}

async function performSingleRefresh() {
    if (refreshPromise) return refreshPromise;
    refreshPromise = (async () => {
        const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
            method: "POST",
            credentials: "include",
        });
        if (!res.ok) {
            throw new Error("Refresh token expired");
        }
        const data = await res.json();
        setStoredAccessToken(data.access_token);
        return data;
    })();
    try {
        return await refreshPromise;
    } finally {
        refreshPromise = null;
    }
}

export async function authenticatedFetch(url, options = {}) {
    if (switchInProgressPromise && !String(url).includes("/auth/switch-tenant")) {
        await switchInProgressPromise.catch(() => {});
    }

    const requestEpoch = currentEpoch;
    let accessToken = getAccessToken();

    const controller = new AbortController();
    if (options.signal) {
        if (options.signal.aborted) controller.abort(options.signal.reason);
        else options.signal.addEventListener("abort", () => controller.abort(options.signal.reason), {once: true});
    }
    inflightControllers.add(controller);

    const makeHeaders = (token) => ({
        ...options.headers,
        ...(token ? {Authorization: `Bearer ${token}`} : {}),
    });

    try {
        let response = await fetch(url, {
            ...options,
            credentials: "include",
            headers: makeHeaders(accessToken),
            signal: controller.signal,
        });

        if (requestEpoch !== currentEpoch) {
            throw new DOMException("Workspace switched", "AbortError");
        }

        if (response.status === 401) {
            try {
                const refreshed = await performSingleRefresh();
                if (requestEpoch !== currentEpoch) {
                    throw new DOMException("Workspace switched", "AbortError");
                }
                accessToken = refreshed.access_token;
                response = await fetch(url, {
                    ...options,
                    credentials: "include",
                    headers: makeHeaders(accessToken),
                    signal: controller.signal,
                });
                if (!response.ok && response.status === 401) {
                    handleAuthFailure();
                }
            } catch (error) {
                if (error?.name === "AbortError") throw error;
                handleAuthFailure();
                throw error;
            }
        }

        return response;
    } finally {
        inflightControllers.delete(controller);
    }
}

export function handleAuthFailure() {
    setStoredAccessToken(null);
    clearSavedQueryCache();
    if (typeof window !== "undefined") {
        window.location.href = "/login";
    }
}
