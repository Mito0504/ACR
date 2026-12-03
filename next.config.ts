import type { NextConfig } from "next";

const CSP =
  "default-src 'self'; script-src 'self' 'unsafe-inline'" +
  (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "") +
  "; style-src 'self' 'unsafe-inline'; img-src 'self' https: data: blob:; font-src 'self'; connect-src 'self'" +
  (process.env.NODE_ENV === "development" ? " ws: wss:" : "") +
  "; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'";

const nextConfig: NextConfig = {
  // Servidor autónomo para el contenedor de Cloud Run (Dockerfile).
  output: "standalone",
  poweredByHeader: false,
  serverExternalPackages: ["@google-cloud/storage", "sharp"],
  // La imagen de portada se sube desde el panel (hasta 12 MB).
  experimental: { serverActions: { bodySizeLimit: "13mb" } },
  // Los datos locales nunca viajan con el servidor.
  outputFileTracingExcludes: { "*": ["./content/**", "./data/medios/**"] },
  expireTime: 300,
  async redirects() {
    // Compatibilidad con las direcciones de PINCEL.
    return [
      { source: "/contact", destination: "/contacto", permanent: true },
      { source: "/bienvenido-pincel", destination: "/", permanent: true },
      { source: "/index.php/:ruta*", destination: "/:ruta*", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy", value: CSP },
          ...(process.env.NODE_ENV === "production" ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
        ],
      },
      {
        source: "/Yglesias/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
    ];
  },
};

export default nextConfig;
