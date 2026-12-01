import type { NextConfig } from "next";

// موقع static بالكامل (مفيش سيرفر) — بيترفع على Firebase Hosting من فولدر out/
// الـ security headers اتنقلت لـ firebase.json
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: false,
  images: {
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
  },
};

export default nextConfig;
