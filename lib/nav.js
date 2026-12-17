import {
    Home,
    IndianRupee,
    Package,
    ShoppingBasket,
    Settings,
    UserCog,
    TrendingUp,
    ShieldCheck,
} from "@/components/icons";

export const NAV_ITEMS = [
    {key: "nav.home", href: "/", icon: Home, mobileTab: true, requiresTenant: true},
    {key: "nav.orders", href: "/orders", icon: Package, mobileTab: true, alsoActive: ["/customers"], requiresTenant: true},
    {key: "nav.products", href: "/products", icon: ShoppingBasket, mobileTab: true, requiresTenant: true},
    {key: "nav.sales", href: "/sales", icon: IndianRupee, requiresTenant: true},
    {key: "nav.profit", href: "/profit", icon: TrendingUp, adminOnly: true, requiresTenant: true},
    {key: "nav.users", href: "/users", icon: UserCog, adminOnly: true, requiresTenant: true},
    {key: "nav.settings", href: "/settings", icon: Settings, requiresTenant: true},
    {key: "nav.superAdmin", href: "/super-admin", icon: ShieldCheck, superAdminOnly: true},
];

export const NEW_ORDER_HREF = "/orders/add-order";

export function isActivePath(pathname, href) {
    if (href === "/") return pathname === "/";
    const item = NAV_ITEMS.find((i) => i.href === href);
    return [href, ...(item?.alsoActive ?? [])].some((h) => pathname === h || pathname.startsWith(`${h}/`));
}

export function visibleNavItems(user, activeTenant = null, isAdminPortal = false) {
    const isAdmin = (activeTenant?.role || user?.role) === "admin";
    const isSuperAdmin = Boolean(user?.is_super_admin);
    const hasTenant = Boolean(activeTenant || user?.active_tenant);

    return NAV_ITEMS.filter((item) => {
        if (isAdminPortal) return Boolean(item.superAdminOnly && isSuperAdmin);
        if (item.superAdminOnly) return isSuperAdmin;
        if (item.requiresTenant && !hasTenant) return false;
        if (item.adminOnly && !isAdmin) return false;
        return true;
    });
}
