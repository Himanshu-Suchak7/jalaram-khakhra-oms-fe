import {Home, IndianRupee, Package, ShoppingBasket, Settings, UserCog, TrendingUp} from "@/components/icons";

// Single source of truth for navigation (sidebar on laptop, bottom bar + "More" on phone).
// `mobileTab: true` items appear in the phone bottom bar; the rest live under "More".
export const NAV_ITEMS = [
    {key: "nav.home", href: "/", icon: Home, mobileTab: true},
    // Customers (khata) live inside Orders, so customer pages light up "Orders".
    {key: "nav.orders", href: "/orders", icon: Package, mobileTab: true, alsoActive: ["/customers"]},
    {key: "nav.products", href: "/products", icon: ShoppingBasket, mobileTab: true},
    {key: "nav.sales", href: "/sales", icon: IndianRupee},
    {key: "nav.profit", href: "/profit", icon: TrendingUp, adminOnly: true},
    {key: "nav.users", href: "/users", icon: UserCog, adminOnly: true},
    {key: "nav.settings", href: "/settings", icon: Settings},
];

export const NEW_ORDER_HREF = "/orders/add-order";

export function isActivePath(pathname, href) {
    if (href === "/") return pathname === "/";
    const item = NAV_ITEMS.find((i) => i.href === href);
    return [href, ...(item?.alsoActive ?? [])].some((h) => pathname === h || pathname.startsWith(`${h}/`));
}

export function visibleNavItems(user) {
    const isAdmin = user?.role === "admin";
    return NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);
}
