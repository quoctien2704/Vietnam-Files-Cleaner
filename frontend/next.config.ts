import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export', // Dòng này cực kỳ quan trọng
  images: {
    unoptimized: true, // Tauri cần cái này vì export không hỗ trợ tối ưu ảnh mặc định
  },
};

export default nextConfig;
