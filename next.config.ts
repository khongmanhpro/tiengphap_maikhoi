import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tạo bản chạy độc lập (.next/standalone) gọn nhẹ để đóng gói Docker / chạy trên VPS
  output: "standalone",
  async redirects() {
    return [
      // đề đọc hiểu DELF B2 cũ đã gộp vào đề đủ 4 kỹ năng
      { source: "/luyen-thi/delf-b2-ce-1", destination: "/luyen-thi/delf-b2-1", permanent: true },
    ];
  },
};

export default nextConfig;
