import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tạo bản chạy độc lập (.next/standalone) gọn nhẹ để đóng gói Docker / chạy trên VPS
  output: "standalone",
};

export default nextConfig;
