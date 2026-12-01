import type { NextConfig } from "next";

// Other path names the old adhvaacademy.in site used for the same sections.
// adhvaacademy.in forwards /blog, /current-affairs, /resources… to the same
// path here; these send its remaining aliases to the matching page.
const legacyInPaths: [string, string][] = [
  ["/adhva-monthly-current-affairs", "/current-affairs"],
  ["/resources/current-affairs", "/current-affairs"],
  ["/mcqs", "/resources/mcqs"],
  ["/pyqs", "/resources/pyqs"],
  ["/scert-notes", "/resources/scert-notes"],
  ["/strategy", "/resources/strategy"],
];

const nextConfig: NextConfig = {
  async redirects() {
    return legacyInPaths.map(([source, destination]) => ({
      source,
      destination,
      permanent: true,
    }));
  },
  serverExternalPackages: ["razorpay", "@prisma/client"],
  experimental: {
    serverActions: {
      bodySizeLimit: "1mb",
    },
  },
};

export default nextConfig;
