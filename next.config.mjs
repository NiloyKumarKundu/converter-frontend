/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config) => {
    // pdfjs-dist requires this alias to avoid a "canvas" native module error
    config.resolve.alias.canvas = false;
    return config;
  },
};

export default nextConfig;
