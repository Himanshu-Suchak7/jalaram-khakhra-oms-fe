/** @type {import('next').NextConfig} */
const nextConfig = {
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
