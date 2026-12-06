/** @type {import('next').NextConfig} */
const nextConfig = {
  // Bill PDF renderer (app/api/render-pdf): keep Chromium out of the bundle and ship its files.
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core"],
  outputFileTracingIncludes: {
    "/api/render-pdf": ["./node_modules/@sparticuz/chromium/bin/**"],
  },
  // Lets phones on the home Wi-Fi open the dev server (e.g. http://192.168.1.2:3000).
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "zjipfxvmbyasmizxmmqx.supabase.co",
        pathname: "/storage/v1/object/**",
      },
    ],
  },
};

export default nextConfig;
