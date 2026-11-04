import { useState } from "react";
import { Link } from "react-router-dom";

// ======================================
// ĐỊNH DẠNG GIÁ
// ======================================

const formatPrice = (price) => {
  const number = Number(price);

  if (price === null || price === undefined || !Number.isFinite(number)) {
    return "Liên hệ";
  }

  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(number);
};

// ======================================
// CHUYỂN URL ẢNH UPLOAD QUA VITE PROXY
// ======================================
// Ảnh upload trước đây có thể được lưu trong SQL dưới dạng:
// http://localhost:8080/api/uploads/images/ten-file.jpg
// Trên iPhone, localhost là điện thoại nên không thể lấy ảnh.
// Dùng đường dẫn /api/... để Vite chuyển tiếp tới Spring Boot.
// Các URL ảnh từ bên ngoài và /images/... vẫn được giữ nguyên.

function resolveImageUrl(value) {
  if (typeof value !== "string") return "";

  const original = value.trim();
  if (!original) return "";

  try {
    const parsed = new URL(original);
    const isLocalBackend =
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") &&
      parsed.port === "8080";
    const isUploadedImage = parsed.pathname.startsWith("/api/uploads/images/");

    if (isLocalBackend && isUploadedImage) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    // URL tương đối như /images/ao.jpg hoặc /api/uploads/images/...:
    // giữ nguyên để trình duyệt tự tải từ cùng origin.
  }

  return original;
}

// ======================================
// PRODUCT CARD - FOOTBALL VINTAGE
// ======================================

function ProductCard({ product }) {
  const [failedImageUrl, setFailedImageUrl] = useState("");

  const imageUrl = resolveImageUrl(product.imageUrl);
  const hasImage = Boolean(imageUrl) && failedImageUrl !== imageUrl;
  const productPath = `/products/${product.productId}`;

  return (
    <article className="group flex h-full flex-col overflow-hidden border border-[#d9d0c0] bg-[#fffdf9] transition-all duration-300 hover:border-[#792f3b] hover:shadow-[0_15px_40px_rgba(40,20,20,0.1)]">
      {/* ẢNH SẢN PHẨM */}
      <Link
        to={productPath}
        className="relative flex h-[320px] items-center justify-center overflow-hidden bg-[#ede8df]"
        aria-label={`Xem ${product.productName}`}
      >
        {hasImage ? (
          <img
            src={imageUrl}
            alt={product.productName}
            loading="lazy"
            onError={() => setFailedImageUrl(imageUrl)}
            className="h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="flex flex-col items-center gap-4 text-[#8c8479]">
            <svg
              width="54"
              height="54"
              viewBox="0 0 64 64"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 12 12 17 4 35l12 6 5-10v23h22V31l5 10 12-6-8-18-8-5-8 8h-8l-8-8Z" />
              <path d="M24 12c1 6 4 9 8 9s7-3 8-9" />
            </svg>

            <span className="text-xs">Chưa có ảnh sản phẩm</span>
          </div>
        )}

        {/* NHÃN THƯƠNG HIỆU CHUNG */}
        <span className="absolute left-4 top-4 border border-[#792f3b]/25 bg-[#f7f4ed]/95 px-3 py-2 text-[9px] font-black uppercase tracking-[0.12em] text-[#792f3b]">
          FV / HERITAGE SPORTSWEAR
        </span>

        {/* MŨI TÊN XEM SẢN PHẨM */}
        <span className="absolute bottom-4 right-4 flex h-10 w-10 translate-y-2 items-center justify-center border border-[#d9d0c0] bg-[#f7f4ed] text-[#792f3b] opacity-0 shadow-sm transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
            <path d="m13 6 6 6-6 6" />
          </svg>
        </span>
      </Link>

      {/* THÔNG TIN SẢN PHẨM */}
      <div className="flex flex-1 flex-col px-5 pb-5 pt-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#792f3b]">
          FOOTBALL VINTAGE
        </p>

        <Link
          to={productPath}
          className="mt-3 block min-h-[48px] font-serif text-[17px] font-bold leading-6 text-[#1c1b19] transition-colors hover:text-[#792f3b]"
        >
          {product.productName}
        </Link>

        <div className="mt-5 h-px w-full bg-[#e4ded4]" />

        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="text-base font-black text-[#792f3b]">
            {formatPrice(product.price)}
          </span>

          <Link
            to={productPath}
            aria-label={`Xem chi tiết ${product.productName}`}
            className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.08em] text-[#1c1b19] transition-colors hover:text-[#792f3b]"
          >
            Xem áo
            <span className="text-lg">→</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
