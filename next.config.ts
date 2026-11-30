import type { NextConfig } from "next";

// Static security headers. The Content-Security-Policy is set per request (with a nonce) in src/proxy.ts.
const DENY_DEVICES = "camera=(), microphone=(), geolocation=(), payment=(), usb=(), display-capture=()";
const STATION_DEVICES = "camera=(self), microphone=(self), geolocation=(), payment=(), usb=(), display-capture=()";

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: DENY_DEVICES },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Camera + microphone ONLY on the officer station (later rule overrides the one above).
      { source: "/officer-station", headers: [{ key: "Permissions-Policy", value: STATION_DEVICES }] },
      { source: "/officer-station/:path*", headers: [{ key: "Permissions-Policy", value: STATION_DEVICES }] },
    ];
  },
};

export default nextConfig;
