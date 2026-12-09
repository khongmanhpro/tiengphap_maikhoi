/** Dữ liệu có cấu trúc schema.org; thoát "<" để nội dung không thể đóng thẻ script */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
