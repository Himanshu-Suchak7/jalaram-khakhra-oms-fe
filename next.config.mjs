/**
 * Environment loading: Next.js reads .env files by itself (`next dev` and a local `next build` use
 * .env.local). On Vercel the variables come from the project settings; .env.local is never
 * committed, so it is never deployed.
 *
 * Guard: local runs must talk to a local backend, and Vercel builds must not point at one.
 * NEXT_PUBLIC_API_URL is baked into the browser bundle, so a wrong value would ship silently.
 */
const ON_VERCEL = Boolean(process.env.VERCEL);
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

function isPrivateHost(host) {
    if (LOCAL_HOSTS.has(host)) return true;
    const m = /^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(host);
    if (!m) return false;
    const [a, b] = [Number(m[1]), Number(m[2])];
    return a === 10 || a === 127 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
}

function checkEnvironment() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
    let host = null;
    try {
        host = new URL(apiUrl).hostname.toLowerCase();
    } catch { /* reported below */ }

    const problems = [];
    if (!host) {
        problems.push(`NEXT_PUBLIC_API_URL is missing or not a URL${ON_VERCEL ? "" : " (set it in .env.local)"}`);
    } else if (ON_VERCEL && isPrivateHost(host)) {
        problems.push(`NEXT_PUBLIC_API_URL points at a local address ('${host}') on Vercel`);
    } else if (!ON_VERCEL && !isPrivateHost(host)) {
        problems.push(`NEXT_PUBLIC_API_URL must be this PC or the home network when running locally, not '${host}'`);
    }
    if (problems.length) {
        throw new Error(`Refusing to run (${ON_VERCEL ? "Vercel" : "local"}):\n  - ${problems.join("\n  - ")}`);
    }
}

checkEnvironment();

/**
 * Local development stores images on the backend (LOCAL_STORAGE_BASE_URL, default
 * http://localhost:8000/uploads/...). Allow those for next/image only when not on Vercel,
 * plus the backend host from NEXT_PUBLIC_API_URL (phone testing over Wi-Fi).
 */
function localImagePatterns() {
    if (ON_VERCEL) return [];
    const hosts = new Map([["localhost:8000", {hostname: "localhost", port: "8000"}], ["127.0.0.1:8000", {hostname: "127.0.0.1", port: "8000"}]]);
    try {
        const api = new URL(process.env.NEXT_PUBLIC_API_URL);
        hosts.set(`${api.hostname}:${api.port}`, {hostname: api.hostname, port: api.port});
    } catch { /* checked above */ }
    return [...hosts.values()].map(({hostname, port}) => ({protocol: "http", hostname, port, pathname: "/uploads/**"}));
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Bill PDF renderer (app/api/render-pdf): keep Chromium out of the bundle and ship its files.
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core"],
  outputFileTracingIncludes: {
    "/api/render-pdf": ["./node_modules/@sparticuz/chromium/bin/**"],
  },
  // Lets phones on the home Wi-Fi and admin.localhost open the dev server.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "*.localhost"],
  images: {
    remotePatterns: [
      // Seoul (current production). Kept through the Mumbai migration and rollback window.
      {
        protocol: "https",
        hostname: "zjipfxvmbyasmizxmmqx.supabase.co",
        pathname: "/storage/v1/object/**",
      },
      // Mumbai: only the public images bucket. Bills and the catalogue are in the private
      // "documents" bucket and are never loaded by the browser or next/image.
      {
        protocol: "https",
        hostname: "dharwtusxeribxiblvlo.supabase.co",
        pathname: "/storage/v1/object/public/uploads/**",
      },
      ...localImagePatterns(),
    ],
    // Next 16 refuses to optimize images from local IPs. Allowed only for the local backend in
    // development; never on Vercel.
    dangerouslyAllowLocalIP: !ON_VERCEL,
  },
};

export default nextConfig;
