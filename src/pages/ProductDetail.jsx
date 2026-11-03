
import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  getProductById,
  getProductVariants,
} from "../services/productService";

import { addToCart } from "../services/cartService";
import { isAuthenticated } from "../services/authService";

// ======================================
// ĐỊNH DẠNG GIÁ TIỀN
// ======================================

const formatPrice = (price) => {
  const number = Number(price);

  if (
    price === null ||
    price === undefined ||
    !Number.isFinite(number)
  ) {
    return "Liên hệ";
  }

  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(number);
};

// ======================================
// NHẬN DIỆN DANH MỤC MỚI
// ======================================

const getCollectionInfo = (product) => {
  const categoryId = String(
    product.categoryId ?? ""
  );

  const categoryName = String(
    product.categoryName ?? ""
  ).toLowerCase();

  if (
    categoryId === "1" ||
    categoryName.includes("áo khoác")
  ) {
    return {
      label: "VINTAGE JACKETS",
      type: "Jackets",
      path: "/products?category=1",
    };
  }

  if (
    categoryId === "2" ||
    categoryName.includes("polo") ||
    categoryName.includes("áo phông")
  ) {
    return {
      label: "SPORT TEES & POLOS",
      type: "Tees & Polos",
      path: "/products?category=2",
    };
  }

  return {
    label: "HERITAGE SPORTSWEAR",
    type: "Collection",
    path: "/products",
  };
};

// ======================================
// TRANG CHI TIẾT SẢN PHẨM
// ======================================

function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [variants, setVariants] = useState([]);
  const [selectedVariant, setSelectedVariant] =
    useState(null);

  const [quantity, setQuantity] = useState(1);

  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] =
    useState(false);

  const [error, setError] = useState("");
  const [cartMessage, setCartMessage] = useState("");
  const [cartError, setCartError] = useState("");

  const [imageError, setImageError] = useState(false);

  // ======================================
  // 1. LẤY THÔNG TIN TỪ SPRING BOOT
  // ======================================

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      try {
        setLoading(true);
        setError("");

        setProduct(null);
        setVariants([]);
        setSelectedVariant(null);
        setQuantity(1);

        setCartMessage("");
        setCartError("");
        setImageError(false);

        const [productData, variantData] =
          await Promise.all([
            getProductById(id),
            getProductVariants(id),
          ]);

        if (
          !productData ||
          !Array.isArray(variantData)
        ) {
          throw new Error(
            "Dữ liệu sản phẩm không hợp lệ."
          );
        }

        if (active) {
          setProduct(productData);
          setVariants(variantData);
        }
      } catch (err) {
        console.error(
          "Lỗi tải chi tiết sản phẩm:",
          err
        );

        if (active) {
          setError(
            err.response?.status === 404
              ? "Sản phẩm không tồn tại hoặc đã ngừng bán."
              : "Không thể tải thông tin sản phẩm."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProduct();

    return () => {
      active = false;
    };
  }, [id]);

  // ======================================
  // 2. CHỌN KÍCH CỠ
  // ======================================

  const handleSelectSize = (variant) => {
    if (
      Number(variant.stockQuantity) <= 0 ||
      addingToCart
    ) {
      return;
    }

    setSelectedVariant(variant);
    setQuantity(1);

    setCartMessage("");
    setCartError("");
  };

  // ======================================
  // 3. KIỂM TRA TỒN KHO
  // ======================================

  const stock = Math.max(
    0,
    Number(selectedVariant?.stockQuantity ?? 0)
  );

  const isOutOfStock =
    selectedVariant !== null && stock <= 0;

  const hasAvailableSizes = variants.some(
    (variant) =>
      Number(variant.stockQuantity) > 0
  );

  // ======================================
  // 4. THÊM VÀO GIỎ HÀNG THẬT
  // ======================================

  const handleAddToCart = async () => {
    if (addingToCart) return;

    setCartMessage("");
    setCartError("");

    if (!selectedVariant) {
      setCartError(
        "Vui lòng chọn kích cỡ trước khi thêm vào giỏ hàng."
      );
      return;
    }

    if (stock <= 0) {
      setCartError(
        "Kích cỡ này hiện đã hết hàng."
      );
      return;
    }

    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > stock
    ) {
      setCartError(
        "Số lượng không hợp lệ hoặc vượt quá tồn kho."
      );
      return;
    }

    // Giữ quy tắc giỏ hàng chỉ dành
    // cho người dùng đã đăng nhập.
    if (!isAuthenticated()) {
      navigate("/login", {
        state: {
          from: `/products/${id}`,
        },
      });
      return;
    }

    try {
      setAddingToCart(true);

      await addToCart(
        selectedVariant.variantId,
        quantity
      );

      setCartMessage(
        `Đã thêm ${quantity} sản phẩm size ${selectedVariant.size} vào giỏ hàng.`
      );
    } catch (err) {
      console.error(
        "Lỗi thêm vào giỏ hàng:",
        err
      );

      const status = err.response?.status;

      if (status === 401) {
        sessionStorage.removeItem(
          "footballshop_token"
        );
        sessionStorage.removeItem(
          "footballshop_user"
        );

        window.dispatchEvent(
          new Event("footballshop-auth-change")
        );

        navigate("/login", {
          state: {
            from: `/products/${id}`,
          },
        });
      } else if (status === 403) {
        setCartError(
          "Tài khoản không được phép thực hiện thao tác này."
        );
      } else if (
        status === 400 ||
        status === 409
      ) {
        setCartError(
          "Không thể thêm sản phẩm. Vui lòng kiểm tra số lượng hoặc tồn kho."
        );
      } else if (status === 404) {
        setCartError(
          "Sản phẩm hoặc kích cỡ không còn tồn tại."
        );
      } else {
        setCartError(
          "Không thể thêm vào giỏ hàng. Vui lòng thử lại."
        );
      }
    } finally {
      setAddingToCart(false);
    }
  };

  // ======================================
  // 5. TRẠNG THÁI ĐANG TẢI
  // ======================================

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#f7f4ed] px-6 text-[#68635c]">
        <div className="text-center">
          <p className="mb-4 text-[10px] font-black uppercase tracking-[0.3em] text-[#792f3b]">
            FOOTBALL VINTAGE
          </p>

          <p className="font-serif text-2xl italic">
            Đang tải sản phẩm...
          </p>
        </div>
      </div>
    );
  }

  // ======================================
  // 6. TRẠNG THÁI LỖI
  // ======================================

  if (error || !product) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center bg-[#f7f4ed] px-6 text-center text-[#1c1b19]">
        <p className="mb-4 text-[10px] font-black uppercase tracking-[0.3em] text-[#792f3b]">
          FOOTBALL VINTAGE
        </p>

        <h2 className="font-serif text-4xl font-bold">
          Product unavailable.
        </h2>

        <p className="mt-5 text-sm text-[#68635c]">
          {error || "Không tìm thấy sản phẩm."}
        </p>

        <Link
          to="/products"
          className="mt-8 bg-[#792f3b] px-7 py-4 text-xs font-black uppercase tracking-wider text-white transition hover:bg-[#5f202e]"
        >
          Quay lại bộ sưu tập →
        </Link>
      </div>
    );
  }

  const collection = getCollectionInfo(product);

  const imageUrl = product.imageUrl?.trim() || "";

  // ======================================
  // 7. GIAO DIỆN CHI TIẾT VINTAGE
  // ======================================

  return (
    <div className="min-h-screen bg-[#f7f4ed] text-[#1c1b19]">

      {/* THANH THƯƠNG HIỆU */}
      <div className="border-b border-[#d9d0c0] bg-[#ebe5da]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-6 py-4 lg:px-12">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#792f3b]">
            HERITAGE SPORTSWEAR
          </p>

          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#465743]">
            MATCHDAY / EVERYDAY
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-6 py-10 lg:px-12 lg:py-14">

        {/* ================================= */}
        {/* BREADCRUMB */}
        {/* ================================= */}

        <nav
          aria-label="Đường dẫn sản phẩm"
          className="mb-10 flex flex-wrap items-center gap-3 text-xs text-[#857d73]"
        >
          <Link
            to="/"
            className="transition hover:text-[#792f3b]"
          >
            Trang chủ
          </Link>

          <span>/</span>

          <Link
            to="/products"
            className="transition hover:text-[#792f3b]"
          >
            Shop All
          </Link>

          <span>/</span>

          <Link
            to={collection.path}
            className="transition hover:text-[#792f3b]"
          >
            {collection.type}
          </Link>

          <span>/</span>

          <span className="font-semibold text-[#1c1b19]">
            {product.productName}
          </span>
        </nav>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">

          {/* ================================= */}
          {/* HÌNH ẢNH SẢN PHẨM */}
          {/* ================================= */}

          <section>
            <div className="relative flex min-h-[460px] items-center justify-center overflow-hidden border border-[#d9d0c0] bg-[#ede8df] sm:min-h-[560px]">

              {imageUrl && !imageError ? (
                <img
                  src={imageUrl}
                  alt={product.productName}
                  onError={() => setImageError(true)}
                  className="h-full max-h-[650px] w-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-4 p-12 text-center text-[#857d73]">

                  <svg
                    width="74"
                    height="74"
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

                  <span className="text-sm">
                    Chưa có ảnh sản phẩm
                  </span>
                </div>
              )}

              {/* NHÃN THƯƠNG HIỆU */}
              <span className="absolute left-5 top-5 border border-[#792f3b]/25 bg-[#f7f4ed]/95 px-4 py-2 text-[10px] font-black uppercase tracking-[0.15em] text-[#792f3b]">
                FV / HERITAGE SPORTSWEAR
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#857d73]">
                Football Vintage / Product Archive
              </p>

              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#792f3b]">
                {collection.label}
              </p>
            </div>

            {/* THÔNG ĐIỆP THỜI TRANG */}
            <div className="mt-8 border-l-[3px] border-[#792f3b] bg-[#ebe5da] px-6 py-5">
              <p className="font-serif text-xl italic text-[#1c1b19]">
                Beyond the pitch. Beyond the game.
              </p>

              <p className="mt-2 text-sm leading-7 text-[#68635c]">
                Thời trang thể thao mang tinh thần cổ điển,
                được lựa chọn cho phong cách hằng ngày.
              </p>
            </div>
          </section>

          {/* ================================= */}
          {/* THÔNG TIN VÀ MUA HÀNG */}
          {/* ================================= */}

          <section className="flex flex-col">

            {/* DANH MỤC */}
            <p className="mb-5 text-[11px] font-black uppercase tracking-[0.28em] text-[#792f3b]">
              {collection.label}
            </p>

            {/* TÊN SẢN PHẨM */}
            <h1 className="font-serif text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              {product.productName}
            </h1>

            {/* SKU */}
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.12em] text-[#857d73]">
              SKU: {product.sku || "Chưa có"}
            </p>

            {/* GIÁ */}
            <div className="mt-7 flex flex-wrap items-end justify-between gap-4">

              <p className="text-3xl font-black text-[#792f3b] sm:text-4xl">
                {formatPrice(product.price)}
              </p>

              <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#465743]">
                {hasAvailableSizes
                  ? "IN STOCK"
                  : "OUT OF STOCK"}
              </p>
            </div>

            <div className="my-8 border-t border-[#d9d0c0]" />

            {/* ================================= */}
            {/* MÔ TẢ SẢN PHẨM */}
            {/* ================================= */}

            <div className="mb-9">

              <h2 className="mb-4 text-xs font-black uppercase tracking-[0.16em] text-[#1c1b19]">
                The Details / Mô tả sản phẩm
              </h2>

              <p className="whitespace-pre-line text-sm leading-8 text-[#68635c]">
                {product.description ||
                  "Thiết kế thời trang thể thao thuộc bộ sưu tập Football Vintage. Thông tin chi tiết sẽ được cập nhật."}
              </p>

            </div>

            {/* ================================= */}
            {/* CHỌN SIZE */}
            {/* ================================= */}

            <div className="mb-9">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                <h2 className="text-xs font-black uppercase tracking-[0.16em]">
                  Select Your Size
                </h2>

                <span className="text-xs text-[#857d73]">
                  {selectedVariant
                    ? `Đã chọn: ${selectedVariant.size}`
                    : "Chưa chọn kích cỡ"}
                </span>

              </div>

              {variants.length === 0 ? (
                <div className="border border-[#d9d0c0] bg-[#fffdf9] p-4 text-sm text-[#68635c]">
                  Sản phẩm chưa có kích cỡ được bán.
                </div>
              ) : (
                <div className="flex flex-wrap gap-3">

                  {variants.map((variant) => {
                    const selected =
                      selectedVariant?.variantId ===
                      variant.variantId;

                    const outOfStock =
                      Number(variant.stockQuantity) <= 0;

                    return (
                      <button
                        key={variant.variantId}
                        type="button"
                        disabled={
                          outOfStock ||
                          addingToCart
                        }
                        onClick={() =>
                          handleSelectSize(variant)
                        }
                        aria-pressed={selected}
                        title={
                          outOfStock
                            ? `Size ${variant.size} đã hết hàng`
                            : `Chọn size ${variant.size}`
                        }
                        className={`relative min-w-[64px] border px-5 py-3.5 text-sm font-black transition ${
                          selected
                            ? "border-[#792f3b] bg-[#792f3b] text-white"
                            : "border-[#d9d0c0] bg-[#fffdf9] text-[#1c1b19] hover:border-[#792f3b] hover:text-[#792f3b]"
                        } ${
                          outOfStock
                            ? "cursor-not-allowed bg-[#ebe5da] text-[#aaa197] opacity-60 line-through"
                            : ""
                        }`}
                      >
                        {variant.size}
                      </button>
                    );
                  })}

                </div>
              )}
            </div>

            {/* ================================= */}
            {/* SỐ LƯỢNG */}
            {/* ================================= */}

            <div className="mb-9">

              <h2 className="mb-5 text-xs font-black uppercase tracking-[0.16em]">
                Quantity / Số lượng
              </h2>

              <div className="flex w-fit items-center border border-[#d9d0c0] bg-[#fffdf9]">

                <button
                  type="button"
                  aria-label="Giảm số lượng"
                  disabled={
                    !selectedVariant ||
                    quantity <= 1 ||
                    addingToCart
                  }
                  onClick={() =>
                    setQuantity((previous) =>
                      Math.max(1, previous - 1)
                    )
                  }
                  className="flex h-12 w-12 items-center justify-center text-xl transition hover:bg-[#ebe5da] disabled:cursor-not-allowed disabled:opacity-30"
                >
                  −
                </button>

                <span className="flex h-12 min-w-[62px] items-center justify-center border-x border-[#d9d0c0] text-sm font-black">
                  {quantity}
                </span>

                <button
                  type="button"
                  aria-label="Tăng số lượng"
                  disabled={
                    !selectedVariant ||
                    quantity >= stock ||
                    addingToCart
                  }
                  onClick={() =>
                    setQuantity((previous) =>
                      Math.min(stock, previous + 1)
                    )
                  }
                  className="flex h-12 w-12 items-center justify-center text-xl transition hover:bg-[#ebe5da] disabled:cursor-not-allowed disabled:opacity-30"
                >
                  +
                </button>
              </div>

              {/* TỒN KHO */}
              <div className="mt-5 text-sm">

                {!selectedVariant ? (
                  <p className="text-[#857d73]">
                    Vui lòng chọn kích cỡ để xem tồn kho.
                  </p>
                ) : isOutOfStock ? (
                  <p className="font-medium text-[#792f3b]">
                    Kích cỡ này đã hết hàng.
                  </p>
                ) : (
                  <p className="font-semibold text-[#465743]">
                    Còn {stock} sản phẩm size{" "}
                    {selectedVariant.size}
                  </p>
                )}
              </div>
            </div>

            {/* ================================= */}
            {/* THÔNG BÁO GIỎ HÀNG */}
            {/* ================================= */}

            {cartError && (
              <div
                role="alert"
                className="mb-6 border-l-4 border-[#792f3b] bg-[#f1e4e3] p-5 text-sm text-[#792f3b]"
              >
                {cartError}
              </div>
            )}

            {cartMessage && (
              <div
                role="status"
                className="mb-6 border-l-4 border-[#465743] bg-[#e8ede4] p-5 text-sm text-[#465743]"
              >
                <p className="font-bold">
                  ✓ {cartMessage}
                </p>

                <Link
                  to="/cart"
                  className="mt-3 inline-block font-black underline underline-offset-4"
                >
                  Xem giỏ hàng →
                </Link>
              </div>
            )}

            {/* ================================= */}
            {/* NÚT THÊM VÀO GIỎ */}
            {/* ================================= */}

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={
                !hasAvailableSizes ||
                isOutOfStock ||
                addingToCart
              }
              className="flex w-full items-center justify-center gap-4 bg-[#792f3b] px-7 py-5 text-sm font-black uppercase tracking-[0.1em] text-white transition hover:bg-[#5f202e] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {addingToCart
                ? "ĐANG THÊM VÀO GIỎ..."
                : !hasAvailableSizes
                  ? "TẠM HẾT HÀNG"
                  : "ADD TO CART / THÊM VÀO GIỎ"}

              {!addingToCart && hasAvailableSizes && (
                <span aria-hidden="true">→</span>
              )}
            </button>

            <p className="mt-4 text-center text-xs text-[#857d73]">
              Bạn cần đăng nhập để thêm sản phẩm vào giỏ hàng.
            </p>

            {/* ================================= */}
            {/* THÔNG TIN BỔ SUNG */}
            {/* ================================= */}

            <div className="mt-10 grid grid-cols-1 gap-6 border-t border-[#d9d0c0] pt-9 sm:grid-cols-2">

              <div>
                <p className="mb-3 text-xs font-black uppercase tracking-[0.13em] text-[#792f3b]">
                  SIZE & AVAILABILITY
                </p>

                <p className="text-sm leading-7 text-[#68635c]">
                  Kích cỡ và số lượng tồn kho được
                  cập nhật từ hệ thống quản lý sản phẩm.
                </p>
              </div>

              <div>
                <p className="mb-3 text-xs font-black uppercase tracking-[0.13em] text-[#792f3b]">
                  PRODUCT INFORMATION
                </p>

                <p className="text-sm leading-7 text-[#68635c]">
                  Xem mô tả sản phẩm để tìm hiểu
                  các thông tin do cửa hàng cung cấp.
                </p>
              </div>
            </div>

            <Link
              to={collection.path}
              className="mt-10 inline-flex w-fit items-center gap-3 text-xs font-black uppercase tracking-[0.1em] text-[#792f3b] transition hover:text-[#1c1b19]"
            >
              ← BACK TO COLLECTION
            </Link>

          </section>
        </div>
      </div>
    </div>
  );
}

export default ProductDetail;
