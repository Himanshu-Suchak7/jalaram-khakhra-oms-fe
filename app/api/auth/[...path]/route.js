import {NextResponse} from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_PATHS = new Set(["login", "refresh", "switch-tenant", "logout", "logout-all", "tenants"]);
const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

function rewriteSetCookieForFrontend(rawCookie, isHttps) {
    const parts = rawCookie
        .split(";")
        .map((p) => p.trim())
        .filter(Boolean)
        .filter((p) => {
            const lower = p.toLowerCase();
            return !lower.startsWith("domain=") && !lower.startsWith("samesite=") && lower !== "secure";
        });
    parts.push("SameSite=Lax");
    if (isHttps) {
        parts.push("Secure");
    }
    if (!parts.some((p) => p.toLowerCase().startsWith("path="))) {
        parts.push("Path=/");
    }
    return parts.join("; ");
}

async function forwardAuth(request, context) {
    const resolvedParams = await context.params;
    const segments = resolvedParams?.path || [];
    const subpath = segments.join("/");
    if (!ALLOWED_PATHS.has(subpath)) {
        return NextResponse.json({detail: "Not found"}, {status: 404});
    }
    if (!API_BASE_URL) {
        return NextResponse.json({detail: "NEXT_PUBLIC_API_URL is not configured"}, {status: 500});
    }

    const targetUrl = `${API_BASE_URL}/auth/${subpath}${request.nextUrl.search || ""}`;
    const headers = new Headers();
    for (const key of ["authorization", "cookie", "content-type", "x-forwarded-for", "user-agent"]) {
        const val = request.headers.get(key);
        if (val) headers.set(key, val);
    }

    const method = request.method.toUpperCase();
    const body = method === "GET" || method === "HEAD" ? undefined : await request.arrayBuffer();

    const upstream = await fetch(targetUrl, {
        method,
        headers,
        body,
        cache: "no-store",
    });

    const payload = await upstream.arrayBuffer();
    const res = new NextResponse(payload, {
        status: upstream.status,
        headers: {
            "content-type": upstream.headers.get("content-type") || "application/json",
            "cache-control": "no-store",
        },
    });

    const proto = (request.headers.get("x-forwarded-proto") || "").toLowerCase();
    const isHttps = proto === "https" || request.nextUrl.protocol === "https:";
    const setCookies =
        typeof upstream.headers.getSetCookie === "function"
            ? upstream.headers.getSetCookie()
            : upstream.headers.get("set-cookie")
                ? [upstream.headers.get("set-cookie")]
                : [];

    for (const c of setCookies) {
        if (c) res.headers.append("set-cookie", rewriteSetCookieForFrontend(c, isHttps));
    }
    return res;
}

export async function GET(request, context) {
    return forwardAuth(request, context);
}

export async function POST(request, context) {
    return forwardAuth(request, context);
}
