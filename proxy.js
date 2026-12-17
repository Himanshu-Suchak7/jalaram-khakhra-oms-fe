import {NextResponse} from "next/server";

const ALLOWED_ADMIN_PATHS = new Set(["/login", "/super-admin"]);

export function isAdminHost(rawHost) {
    const host = String(rawHost || "").split(":")[0].trim().toLowerCase();
    if (!host) return false;
    const configured = (process.env.NEXT_PUBLIC_ADMIN_HOST || "").trim().toLowerCase();
    if (configured && host === configured) return true;
    return host.startsWith("admin.");
}

export function proxy(request) {
    const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
    if (!isAdminHost(host)) {
        return NextResponse.next();
    }

    const {pathname} = request.nextUrl;

    if (
        pathname.startsWith("/_next") ||
        pathname.startsWith("/api") ||
        pathname.startsWith("/favicon") ||
        pathname.startsWith("/manifest") ||
        pathname.startsWith("/placeholder-") ||
        /\.(png|jpg|jpeg|webp|svg|ico)$/i.test(pathname)
    ) {
        return NextResponse.next();
    }

    if (pathname === "/") {
        const url = request.nextUrl.clone();
        url.pathname = "/super-admin";
        return NextResponse.rewrite(url);
    }

    if (ALLOWED_ADMIN_PATHS.has(pathname)) {
        return NextResponse.next();
    }

    // Redirect any tenant workspace path on admin.* back to the super-admin root.
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
}

export const config = {
    matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
