
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  getCart,
  updateCartItem,
  removeCartItem,
} from "../services/cartService";

import {
  isAuthenticated,
  logoutUser,
} from "../services/authService";

// ======================================
// FOOTBALL VINTAGE - CẤU HÌNH
// ======================================

const EMPTY_CART = {
  items: [],
  totalQuantity: 0,
  totalAmount: 0,
};

// ======================================
// ĐỊNH DẠNG TIỀN VNĐ
// ======================================

const formatPrice = (price) => {
  const number = Number(price);

  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(
    Number.isFinite(number) ? number : 0
  );
};

// ======================================
// ẢNH SẢN PHẨM TRONG GIỎ
// ======================================

function CartProductImage({
  imageUrl,
  productName,
}) {
  const [failedUrl, setFailedUrl] =
    useState("");

  const url = String(imageUrl || "").trim();

  const hasImage =
    Boolean(url) && failedUrl !== url;

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden bg-[#ede8df]">

      {hasImage ? (
        <img
          src={url}
          alt={productName}
          loading="lazy"
          onError={() => setFailedUrl(url)}
          className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="flex flex-col items-center gap-3 text-[#857d73]">

          <svg
            width="66"
            height="66"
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

          <span className="text-[10px] font-bold uppercase tracking-[0.14em]">
            Football Vintage
          </span>

        </div>
      )}

    </div>
  );
}

// ======================================
// TRANG GIỎ HÀNG
// ======================================

function Cart() {
  const navigate = useNavigate();

  const [cart, setCart] = useState(
    EMPTY_CART
  );

  const [loading, setLoading] =
    useState(true);

  const [processingId, setProcessingId] =
    useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Ngăn thao tác trùng khi API đang chạy.
  const processingRef = useRef(false);

  // Ngăn cập nhật state khi đã rời trang.
  const mountedRef = useRef(false);

  // ======================================
  // 1. TOKEN KHÔNG HỢP LỆ
  // ======================================

  const handleUnauthorized = useCallback(() => {
    logoutUser();

    window.dispatchEvent(
      new Event("footballshop-auth-change")
    );

    navigate("/login", {
      replace: true,
      state: {
        from: "/cart",
      },
    });
  }, [navigate]);

  // ======================================
  // 2. LẤY GIỎ HÀNG TỪ BACKEND
  // ======================================

  const fetchCart = useCallback(
    async ({ initial = false } = {}) => {
      try {
        if (initial && mountedRef.current) {
          setLoading(true);
        }

        if (mountedRef.current) {
          setError("");
        }

        const data = await getCart();

        if (
          !data ||
          !Array.isArray(data.items)
        ) {
          throw new Error(
            "Dữ liệu giỏ hàng không hợp lệ."
          );
        }

        if (mountedRef.current) {
          setCart(data);
        }

        return true;
      } catch (err) {
        console.error(
          "Lỗi tải giỏ hàng:",
          err
        );

        if (
          err.response?.status === 401
        ) {
          if (mountedRef.current) {
            handleUnauthorized();
          }

          return false;
        }

        if (mountedRef.current) {
          setError(
            "Không thể tải giỏ hàng. Vui lòng thử lại."
          );
        }

        return false;
      } finally {
        if (initial && mountedRef.current) {
          setLoading(false);
        }
      }
    },
    [handleUnauthorized]
  );

  // ======================================
  // 3. KIỂM TRA ĐĂNG NHẬP
  // ======================================

  useEffect(() => {
    mountedRef.current = true;

    if (!isAuthenticated()) {
      handleUnauthorized();
    } else {
      fetchCart({
        initial: true,
      });
    }

    return () => {
      mountedRef.current = false;
    };
  }, [
    fetchCart,
    handleUnauthorized,
  ]);

  // ======================================
  // 4. CẬP NHẬT SỐ LƯỢNG
  // ======================================

  const handleUpdateQuantity = async (
    item,
    newQuantity
  ) => {
    if (
      !Number.isInteger(newQuantity) ||
      newQuantity < 1 ||
      processingRef.current
    ) {
      return;
    }

    const cartItemId = item.cartItemId;

    try {
      processingRef.current = true;

      setProcessingId(cartItemId);
      setError("");
      setMessage("");

      // Giữ nguyên chữ ký API cũ:
      // cartItemId, quantity, variantId
      await updateCartItem(
        cartItemId,
        newQuantity,
        item.variantId
      );

      const refreshed = await fetchCart();

      if (refreshed && mountedRef.current) {
        setMessage(
          "Đã cập nhật số lượng sản phẩm."
        );
      }
    } catch (err) {
      console.error(
        "Lỗi cập nhật giỏ hàng:",
        err
      );

      const status = err.response?.status;

      if (status === 401) {
        handleUnauthorized();
        return;
      }

      if (mountedRef.current) {
        if (
          status === 400 ||
          status === 409
        ) {
          setError(
            "Số lượng không hợp lệ hoặc vượt quá tồn kho."
          );
        } else if (status === 404) {
          setError(
            "Sản phẩm trong giỏ không còn tồn tại."
          );
        } else {
          setError(
            "Không thể cập nhật giỏ hàng. Vui lòng thử lại."
          );
        }
      }
    } finally {
      processingRef.current = false;

      if (mountedRef.current) {
        setProcessingId(null);
      }
    }
  };

  // ======================================
  // 5. XÓA SẢN PHẨM
  // ======================================

  const handleRemoveItem = async (
    cartItemId
  ) => {
    if (processingRef.current) return;

    try {
      processingRef.current = true;

      setProcessingId(cartItemId);
      setError("");
      setMessage("");

      await removeCartItem(cartItemId);

      const refreshed = await fetchCart();

      if (refreshed && mountedRef.current) {
        setMessage(
          "Đã xóa sản phẩm khỏi giỏ hàng."
        );
      }
    } catch (err) {
      console.error(
        "Lỗi xóa sản phẩm:",
        err
      );

      if (
        err.response?.status === 401
      ) {
        handleUnauthorized();
        return;
      }

      if (mountedRef.current) {
        setError(
          "Không thể xóa sản phẩm. Vui lòng thử lại."
        );
      }
    } finally {
      processingRef.current = false;

      if (mountedRef.current) {
        setProcessingId(null);
      }
    }
  };

  // ======================================
  // 6. TRẠNG THÁI ĐANG TẢI
  // ======================================

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#f7f4ed] px-6 text-center text-[#68635c]">

        <div>
          <p className="mb-4 text-[10px] font-black uppercase tracking-[0.3em] text-[#792f3b]">
            FOOTBALL VINTAGE
          </p>

          <p className="font-serif text-2xl italic">
            Đang tải giỏ hàng...
          </p>
        </div>

      </div>
    );
  }

  // ======================================
  // 7. DỮ LIỆU GIỎ HÀNG
  // ======================================

  const items = Array.isArray(cart.items)
    ? cart.items
    : [];

  const totalQuantity = Number(
    cart.totalQuantity || 0
  );

  const totalAmount = Number(
    cart.totalAmount || 0
  );

  // ======================================
  // 8. GIAO DIỆN FOOTBALL VINTAGE
  // ======================================

  return (
    <div className="min-h-screen bg-[#f7f4ed] text-[#1c1b19]">

      {/* ================================= */}
      {/* BRAND STRIP */}
      {/* ================================= */}

      <div className="border-b border-[#d9d0c0] bg-[#ebe5da]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-6 py-4 lg:px-12">

          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#792f3b]">
            FOOTBALL VINTAGE / YOUR BAG
          </p>

          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#465743]">
            HERITAGE SPORTSWEAR
          </p>

        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-6 py-10 lg:px-12 lg:py-14">

        {/* ================================= */}
        {/* BREADCRUMB */}
        {/* ================================= */}

        <nav
          aria-label="Đường dẫn giỏ hàng"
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

          <span className="font-semibold text-[#1c1b19]">
            Your Bag
          </span>
        </nav>

        {/* ================================= */}
        {/* HEADER */}
        {/* ================================= */}

        <div className="mb-11 flex flex-col justify-between gap-5 border-b border-[#d9d0c0] pb-9 sm:flex-row sm:items-end">

          <div>
            <p className="mb-4 text-[10px] font-black uppercase tracking-[0.3em] text-[#792f3b]">
              FOOTBALL VINTAGE / SHOPPING BAG
            </p>

            <h1 className="font-serif text-5xl font-bold tracking-tight sm:text-6xl">
              Your{" "}
              <span className="italic text-[#792f3b]">
                Bag.
              </span>
            </h1>

            <p className="mt-5 text-sm leading-7 text-[#68635c]">
              Bạn đang có{" "}
              <span className="font-bold text-[#1c1b19]">
                {totalQuantity}
              </span>{" "}
              sản phẩm trong giỏ hàng.
            </p>
          </div>

          <Link
            to="/products"
            className="inline-flex w-fit items-center gap-3 text-xs font-black uppercase tracking-[0.1em] text-[#792f3b] transition hover:text-[#1c1b19]"
          >
            ← CONTINUE SHOPPING
          </Link>

        </div>

        {/* ================================= */}
        {/* THÔNG BÁO LỖI */}
        {/* ================================= */}

        {error && (
          <div
            role="alert"
            className="mb-7 border-l-4 border-[#792f3b] bg-[#f1e4e3] p-5 text-sm text-[#792f3b]"
          >
            {error}

            <button
              type="button"
              onClick={() => {
                setMessage("");
                fetchCart({
                  initial: true,
                });
              }}
              disabled={processingId !== null}
              className="ml-3 font-black underline underline-offset-4 disabled:opacity-40"
            >
              Tải lại
            </button>
          </div>
        )}

        {/* ================================= */}
        {/* THÔNG BÁO THÀNH CÔNG */}
        {/* ================================= */}

        {message && (
          <div
            role="status"
            className="mb-7 border-l-4 border-[#465743] bg-[#e8ede4] p-5 text-sm font-medium text-[#465743]"
          >
            ✓ {message}
          </div>
        )}

        {/* ================================= */}
        {/* GIỎ HÀNG TRỐNG */}
        {/* ================================= */}

        {items.length === 0 ? (
          <section className="border border-[#d9d0c0] bg-[#fffdf9] px-6 py-20 text-center">

            <div className="mx-auto mb-8 flex h-20 w-20 items-center justify-center rounded-full border border-[#d9d0c0] bg-[#f7f4ed]">

              <svg
                width="36"
                height="36"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#792f3b"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 8h12l1 12H5L6 8Z" />
                <path d="M9 9V6a3 3 0 0 1 6 0v3" />
              </svg>

            </div>

            <p className="mb-4 text-[10px] font-black uppercase tracking-[0.25em] text-[#792f3b]">
              YOUR COLLECTION STARTS HERE
            </p>

            <h2 className="font-serif text-3xl font-bold italic sm:text-4xl">
              Your bag is empty.
            </h2>

            <p className="mx-auto mt-5 max-w-md text-sm leading-8 text-[#68635c]">
              Chưa có sản phẩm nào trong giỏ hàng.
              Hãy khám phá bộ sưu tập áo khoác vintage,
              áo phông và polo thể thao của Football Vintage.
            </p>

            <Link
              to="/products"
              className="mt-9 inline-flex items-center gap-5 bg-[#792f3b] px-8 py-4 text-xs font-black uppercase tracking-[0.1em] text-white transition hover:bg-[#5f202e]"
            >
              EXPLORE COLLECTION
              <span>→</span>
            </Link>

          </section>
        ) : (

          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">

            {/* ============================= */}
            {/* DANH SÁCH SẢN PHẨM */}
            {/* ============================= */}

            <section
              aria-label="Danh sách sản phẩm trong giỏ"
              className="space-y-5"
            >

              {items.map((item) => {
                const isProcessing =
                  processingId ===
                  item.cartItemId;

                const productPath =
                  `/products/${item.productId}`;

                const quantity = Number(
                  item.quantity || 0
                );

                return (
                  <article
                    key={item.cartItemId}
                    className="group flex flex-col gap-5 border border-[#d9d0c0] bg-[#fffdf9] p-5 sm:flex-row sm:gap-6"
                  >

                    {/* ==================== */}
                    {/* ẢNH SẢN PHẨM */}
                    {/* ==================== */}

                    <Link
                      to={productPath}
                      aria-label={`Xem ${item.productName}`}
                      className="block h-[230px] w-full shrink-0 overflow-hidden sm:h-[210px] sm:w-[165px]"
                    >
                      <CartProductImage
                        imageUrl={item.imageUrl}
                        productName={item.productName}
                      />
                    </Link>

                    {/* ==================== */}
                    {/* THÔNG TIN SẢN PHẨM */}
                    {/* ==================== */}

                    <div className="flex min-w-0 flex-1 flex-col">

                      <div className="flex items-start justify-between gap-4">

                        <div className="min-w-0">

                          <p className="mb-3 text-[10px] font-black uppercase tracking-[0.15em] text-[#792f3b]">
                            FOOTBALL VINTAGE
                          </p>

                          <Link
                            to={productPath}
                            className="font-serif text-xl font-bold leading-7 text-[#1c1b19] transition hover:text-[#792f3b]"
                          >
                            {item.productName}
                          </Link>

                          <p className="mt-3 break-all text-xs text-[#857d73]">
                            SKU: {item.sku || "—"}
                          </p>

                          <div className="mt-4 flex flex-wrap items-center gap-3">

                            <span className="border border-[#d9d0c0] bg-[#f7f4ed] px-3 py-1.5 text-xs font-black uppercase text-[#1c1b19]">
                              SIZE: {item.size || "—"}
                            </span>

                          </div>

                        </div>

                        {/* XÓA */}
                        <button
                          type="button"
                          disabled={
                            processingId !== null
                          }
                          onClick={() =>
                            handleRemoveItem(
                              item.cartItemId
                            )
                          }
                          aria-label={`Xóa ${item.productName}`}
                          title="Xóa khỏi giỏ hàng"
                          className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#d9d0c0] text-[#857d73] transition hover:border-[#792f3b] hover:bg-[#792f3b] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <svg
                            width="17"
                            height="17"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            aria-hidden="true"
                          >
                            <path d="M18 6 6 18M6 6l12 12" />
                          </svg>
                        </button>

                      </div>

                      {/* ==================== */}
                      {/* SỐ LƯỢNG VÀ GIÁ */}
                      {/* ==================== */}

                      <div className="mt-auto flex flex-wrap items-end justify-between gap-5 pt-7">

                        <div>

                          <p className="mb-3 text-[10px] font-black uppercase tracking-[0.12em] text-[#857d73]">
                            QUANTITY
                          </p>

                          <div className="flex w-fit items-center border border-[#d9d0c0] bg-[#f7f4ed]">

                            <button
                              type="button"
                              aria-label={`Giảm số lượng ${item.productName}`}
                              disabled={
                                processingId !== null ||
                                quantity <= 1
                              }
                              onClick={() =>
                                handleUpdateQuantity(
                                  item,
                                  quantity - 1
                                )
                              }
                              className="flex h-10 w-10 items-center justify-center text-lg transition hover:bg-[#ebe5da] disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              −
                            </button>

                            <span className="flex h-10 min-w-[42px] items-center justify-center border-x border-[#d9d0c0] text-sm font-black">
                              {quantity}
                            </span>

                            <button
                              type="button"
                              aria-label={`Tăng số lượng ${item.productName}`}
                              disabled={
                                processingId !== null
                              }
                              onClick={() =>
                                handleUpdateQuantity(
                                  item,
                                  quantity + 1
                                )
                              }
                              className="flex h-10 w-10 items-center justify-center text-lg transition hover:bg-[#ebe5da] disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              +
                            </button>

                          </div>
                        </div>

                        <div className="text-right">

                          <p className="mb-2 text-xs text-[#857d73]">
                            {formatPrice(item.price)} / chiếc
                          </p>

                          <p className="text-xl font-black text-[#792f3b]">
                            {formatPrice(item.subtotal)}
                          </p>

                        </div>
                      </div>

                      {isProcessing && (
                        <p
                          role="status"
                          className="mt-4 text-xs font-bold text-[#792f3b]"
                        >
                          Đang cập nhật giỏ hàng...
                        </p>
                      )}

                    </div>
                  </article>
                );
              })}

              <div className="pt-5">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-3 text-xs font-black uppercase tracking-[0.1em] text-[#792f3b] transition hover:text-[#1c1b19]"
                >
                  ← CONTINUE SHOPPING
                </Link>
              </div>

            </section>

            {/* ============================= */}
            {/* ORDER SUMMARY */}
            {/* ============================= */}

            <aside aria-label="Tóm tắt giỏ hàng">

              <div className="sticky top-28 border border-[#d9d0c0] bg-[#fffdf9] p-7">

                <p className="mb-3 text-[10px] font-black uppercase tracking-[0.2em] text-[#792f3b]">
                  YOUR ORDER
                </p>

                <h2 className="font-serif text-3xl font-bold">
                  Order{" "}
                  <span className="italic text-[#792f3b]">
                    Summary.
                  </span>
                </h2>

                <div className="mt-8 border-t border-[#d9d0c0] pt-7">

                  <div className="space-y-5 text-sm">

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#68635c]">
                        Số lượng sản phẩm
                      </span>

                      <span className="font-bold text-[#1c1b19]">
                        {totalQuantity}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#68635c]">
                        Tạm tính
                      </span>

                      <span className="font-bold text-[#1c1b19]">
                        {formatPrice(totalAmount)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#68635c]">
                        Phí vận chuyển
                      </span>

                      <span className="text-xs font-medium text-[#857d73]">
                        Chưa tính
                      </span>
                    </div>

                  </div>

                  <div className="my-7 border-t border-[#d9d0c0]" />

                  <div className="flex items-start justify-between gap-4">

                    <span className="text-sm font-black">
                      Tổng tạm tính
                    </span>

                    <span className="text-2xl font-black text-[#792f3b]">
                      {formatPrice(totalAmount)}
                    </span>

                  </div>

                  <p className="mt-5 text-xs leading-6 text-[#857d73]">
                    Tổng tiền cuối cùng và phí vận chuyển
                    sẽ được xác nhận tại bước thanh toán.
                  </p>

                  {/* THANH TOÁN */}
                  <Link
                    to="/checkout"
                    aria-disabled={
                      processingId !== null
                    }
                    onClick={(event) => {
                      if (processingId !== null) {
                        event.preventDefault();
                      }
                    }}
                    className={`mt-8 flex w-full items-center justify-center gap-3 bg-[#792f3b] px-5 py-4 text-center text-xs font-black uppercase tracking-[0.08em] text-white transition hover:bg-[#5f202e] ${
                      processingId !== null
                        ? "pointer-events-none opacity-50"
                        : ""
                    }`}
                  >
                    PROCEED TO CHECKOUT
                    <span aria-hidden="true">→</span>
                  </Link>

                  <p className="mt-5 text-center text-xs text-[#857d73]">
                    Thanh toán khi nhận hàng (COD).
                  </p>

                </div>

              </div>

              {/* FOOTBALL VINTAGE STATEMENT */}
              <div className="mt-5 border-l-[3px] border-[#792f3b] bg-[#ebe5da] px-6 py-5">

                <p className="font-serif text-lg italic text-[#1c1b19]">
                  Beyond the pitch.
                </p>

                <p className="mt-2 text-xs leading-6 text-[#68635c]">
                  Football Vintage / Heritage Sportswear.
                  Trang phục thể thao cho phong cách
                  hằng ngày.
                </p>

              </div>

            </aside>

          </div>
        )}

      </div>
    </div>
  );
}

export default Cart;
