/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config) => {
    config.externals.push("pino-pretty", "lokijs", "encoding");
    return config;
  },
  turbopack: {
    resolveAlias: {
      // Add aliases if needed
    },
  },
};

module.exports = nextConfig;