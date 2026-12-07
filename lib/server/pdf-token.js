import "server-only";
import crypto from "crypto";

// Invoice PDF token: "<payload base64url>.<HMAC-SHA256 base64url>", signed by the backend
// with OMS_PDF_TOKEN_SECRET. Payload: {v, exp, invoice} or {v, exp, catalogue}.

function base64urlToBuffer(input) {
    const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
    const padLen = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + "=".repeat(padLen);
    return Buffer.from(padded, "base64");
}

function safeEqual(a, b) {
    const aBuf = Buffer.from(a);
    const bBuf = Buffer.from(b);
    if (aBuf.length !== bBuf.length) return false;
    return crypto.timingSafeEqual(aBuf, bBuf);
}

/** kind: "invoice" (default) or "catalogue". A token only opens its own kind of page. */
export function verifyToken(token, secret, kind = "invoice") {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [payloadB64, sigB64] = parts;

    const expectedSig = crypto.createHmac("sha256", secret).update(payloadB64).digest("base64url");
    if (!safeEqual(expectedSig, sigB64)) return null;

    const payloadJson = base64urlToBuffer(payloadB64).toString("utf8");
    const payload = JSON.parse(payloadJson);
    if (!payload || typeof payload !== "object") return null;

    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== "number" || payload.exp < now) return null;
    if (!payload[kind] || typeof payload[kind] !== "object") return null;

    return payload;
}

