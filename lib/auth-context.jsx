"use client";

import {createContext, useCallback, useContext, useEffect, useRef, useState} from "react";
import {useRouter, usePathname} from "next/navigation";
import {logout, refreshToken, switchWorkspace} from "@/lib/auth";
import {
    abortAllInflightRequests,
    getAccessToken,
    setStoredAccessToken,
    setWorkspaceSwitchLock,
} from "@/lib/api";
import {clearSavedQueryCache} from "@/lib/query-cache";
import {getCurrentUser} from "@/lib/user";

const AuthContext = createContext(null);
const AUTH_CHANNEL = "oms-auth-sync";

export function AuthProvider({children}) {
    const [accessToken, setAccessToken] = useState(null);
    const [user, setUser] = useState(null);
    const [activeTenant, setActiveTenant] = useState(null);
    const [tenants, setTenants] = useState([]);
    const [switchingTenant, setSwitchingTenant] = useState(false);
    const [workspaceEpoch, setWorkspaceEpoch] = useState(0);
    const [loading, setLoading] = useState(true);
    const channelRef = useRef(null);
    const isAdminPortal =
        typeof window !== "undefined" &&
        (window.location.hostname.toLowerCase().startsWith("admin.") ||
            (process.env.NEXT_PUBLIC_ADMIN_HOST &&
                window.location.hostname.toLowerCase() === process.env.NEXT_PUBLIC_ADMIN_HOST.toLowerCase()));

    const router = useRouter();
    const pathname = usePathname();

    const applyMePayload = useCallback((me) => {
        setUser(me);
        setActiveTenant(me?.active_tenant || null);
        setTenants(me?.tenants || []);
    }, []);

    // Synchronize logout or workspace changes across browser tabs safely.
    useEffect(() => {
        if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return;
        const ch = new BroadcastChannel(AUTH_CHANNEL);
        channelRef.current = ch;
        ch.onmessage = async (event) => {
            const msg = event.data;
            if (!msg) return;
            if (msg.type === "LOGOUT") {
                abortAllInflightRequests();
                setStoredAccessToken(null);
                clearSavedQueryCache();
                setAccessToken(null);
                setUser(null);
                setActiveTenant(null);
                setTenants([]);
                if (window.location.pathname !== "/login") {
                    window.location.href = "/login";
                }
            } else if (msg.type === "TENANT_SWITCHED") {
                abortAllInflightRequests();
                clearSavedQueryCache();
                try {
                    const refreshed = await refreshToken();
                    setAccessToken(refreshed.access_token);
                    const me = await getCurrentUser();
                    applyMePayload(me);
                    setWorkspaceEpoch((e) => e + 1);
                } catch {
                    window.location.href = "/login";
                }
            }
        };
        return () => ch.close();
    }, [applyMePayload]);

    useEffect(() => {
        if (pathname === "/login" || pathname === "/invoice-pdf" || pathname === "/catalogue-pdf") {
            // eslint-disable-next-line react-hooks/set-state-in-effect -- reset sign-in state when the page changes
            setAccessToken(null);
            setUser(null);
            setActiveTenant(null);
            setTenants([]);
            setLoading(false);
            return;
        }

        if (user && getAccessToken()) {
            setLoading(false);
            return;
        }

        async function initAuth() {
            try {
                let token = getAccessToken();
                if (!token) {
                    const tokenData = await refreshToken();
                    token = tokenData.access_token;
                }
                setAccessToken(token);
                const me = await getCurrentUser();
                if (isAdminPortal && !me?.is_super_admin) {
                    await logout().catch(() => {});
                    setAccessToken(null);
                    setUser(null);
                    setActiveTenant(null);
                    setTenants([]);
                    router.replace("/login");
                    return;
                }
                applyMePayload(me);
            } catch {
                setStoredAccessToken(null);
                setAccessToken(null);
                setUser(null);
                setActiveTenant(null);
                setTenants([]);
                if (pathname !== "/login") {
                    router.replace("/login");
                }
            } finally {
                setLoading(false);
            }
        }

        initAuth();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pathname]);

    const switchTenant = useCallback(async (targetTenantId, queryClient = null) => {
        if (!targetTenantId || switchingTenant) return;
        if (activeTenant?.id === targetTenantId) return;

        setSwitchingTenant(true);
        const switchTask = (async () => {
            abortAllInflightRequests();
            if (queryClient) {
                await queryClient.cancelQueries().catch(() => {});
                queryClient.clear();
            }
            clearSavedQueryCache();

            const data = await switchWorkspace(targetTenantId);
            setAccessToken(data.access_token);
            const me = await getCurrentUser();
            applyMePayload(me);
            setWorkspaceEpoch((e) => e + 1);
            channelRef.current?.postMessage({type: "TENANT_SWITCHED", tenantId: targetTenantId});
        })();

        setWorkspaceSwitchLock(switchTask);
        try {
            await switchTask;
        } finally {
            setWorkspaceSwitchLock(null);
            setSwitchingTenant(false);
        }
    }, [activeTenant?.id, applyMePayload, switchingTenant]);

    const broadcastLogout = useCallback(() => {
        channelRef.current?.postMessage({type: "LOGOUT"});
    }, []);

    const role = activeTenant?.role || user?.role || null;
    const isSuperAdmin = Boolean(user?.is_super_admin);

    return (
        <AuthContext.Provider
            value={{
                accessToken,
                setAccessToken,
                user,
                setUser,
                activeTenant,
                setActiveTenant,
                tenants,
                setTenants,
                role,
                isSuperAdmin,
                isAdminPortal,
                switchingTenant,
                workspaceEpoch,
                switchTenant,
                broadcastLogout,
                refreshProfile: async () => {
                    const me = await getCurrentUser();
                    applyMePayload(me);
                    return me;
                },
                loading,
            }}
        >
            {!loading && children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
