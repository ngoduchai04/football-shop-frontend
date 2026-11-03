
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { getCart } from "../services/cartService";
import { createOrder } from "../services/orderService";
import {
  isAuthenticated,
  logoutUser,
} from "../services/authService";

// ======================================
// ĐỊNH DẠNG GIÁ TIỀN
// ======================================

const formatPrice = (price) => {
  const number = Number(price);

  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(number) ? number : 0);
};

// ======================================
// ẢNH SẢN PHẨM TRONG CHECKOUT
// ======================================

function CheckoutProductImage({ item }) {
  const [failedUrl, setFailedUrl] = useState("");

  const imageUrl = String(item.imageUrl || "").trim();
  const hasImage =
    Boolean(imageUrl) && failedUrl !== imageUrl;

  return (
    <div className="flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden bg-[#ede8df]">
      {hasImage ? (
        <img
          src={imageUrl}
          alt={item.productName}
          loading="lazy"
          onError={() => setFailedUrl(imageUrl)}
          className="h-full w-full object-contain"
        />
      ) : (
        <svg
          width="40"
          height="40"
          viewBox="0 0 64 64"
          fill="none"
          stroke="#857d73"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M20 12 12 17 4 35l12 6 5-10v23h22V31l5 10 12-6-8-18-8-5-8 8h-8l-8-8Z" />
          <path d="M24 12c1 6 4 9 8 9s7-3 8-9" />
        </svg>
      )}
    </div>
  );
}

// ======================================
// TRANG THANH TOÁN
// ======================================

function Checkout() {
  const navigate = useNavigate();

  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [successOrderId, setSuccessOrderId] =
    useState(null);

  const [form, setForm] = useState({
    recipientName: "",
    phone: "",
    shippingAddress: "",
    note: "",
  });

  // Chống gửi trùng khi người dùng nhấn liên tục.
  const submittingRef = useRef(false);

  // ======================================
  // 1. XỬ LÝ PHIÊN ĐĂNG NHẬP
  // ======================================

  const handleUnauthorized = () => {
    logoutUser();

    window.dispatchEvent(
      new Event("footballshop-auth-change")
    );

    navigate("/login", {
      replace: true,
      state: {
        from: "/checkout",
      },
    });
  };

  // ======================================
  // 2. LẤY GIỎ HÀNG
  // ======================================

  useEffect(() => {
    let active = true;

    async function loadCart() {
      if (!isAuthenticated()) {
        navigate("/login", {
          replace: true,
          state: {
            from: "/checkout",
          },
        });
        return;
      }

      try {
        setLoading(true);
        setError("");

        const data = await getCart();

        if (!data || !Array.isArray(data.items)) {
          throw new Error("Dữ liệu giỏ hàng không hợp lệ.");
        }

        if (active) {
          setCart(data);
        }
      } catch (err) {
        console.error("Lỗi tải giỏ hàng:", err);

        if (!active) return;

        if (err.response?.status === 401) {
          handleUnauthorized();
          return;
        }

        setError(
          "Không thể tải giỏ hàng. Vui lòng quay lại giỏ hàng và thử lại."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadCart();

    return () => {
      active = false;
    };
  }, [navigate]);

  // ======================================
  // 3. CẬP NHẬT THÔNG TIN NGƯỜI NHẬN
  // ======================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ======================================
  // 4. XÁC NHẬN ĐẶT HÀNG
  // ======================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (
      submittingRef.current ||
      successOrderId !== null
    ) {
      return;
    }

    setError("");

    const recipientName = form.recipientName.trim();
    const phone = form.phone.trim();
    const shippingAddress = form.shippingAddress.trim();
    const note = form.note.trim();

    if (!recipientName || !phone || !shippingAddress) {
      setError(
        "Vui lòng nhập đầy đủ thông tin nhận hàng."
      );
      return;
    }

    if (!/^[0-9+().\s-]{9,20}$/.test(phone)) {
      setError("Số điện thoại không hợp lệ.");
      return;
    }

    if (!cart?.items?.length) {
      setError(
        "Giỏ hàng đang trống, không thể đặt hàng."
      );
      return;
    }

    try {
      submittingRef.current = true;
      setSubmitting(true);

      // Giữ đúng cấu trúc request của Backend cũ.
      const orderData = {
        recipientName,
        phone,
        shippingAddress,
        note,
        paymentMethod: "COD",
      };

      const result = await createOrder(orderData);

      if (result?.orderId == null) {
        throw new Error(
          "Không tìm thấy mã đơn trong phản hồi."
        );
      }

      setSuccessOrderId(result.orderId);

      // Backend chịu trách nhiệm xử lý giỏ hàng.
      setCart(null);
    } catch (err) {
      console.error("Lỗi đặt hàng:", err);

      const status = err.response?.status;

      if (status === 401) {
        handleUnauthorized();
        return;
      }

      if (status === 400 || status === 409) {
        setError(
          "Không thể đặt hàng. Giỏ hàng hoặc tồn kho có thể đã thay đổi. Vui lòng kiểm tra lại."
        );
      } else if (status === 404) {
        setError(
          "Có sản phẩm trong giỏ không còn tồn tại."
        );
      } else if (
        err.message ===
        "Không tìm thấy mã đơn trong phản hồi."
      ) {
        setError(
          "Backend đã phản hồi nhưng thiếu mã đơn. Hãy kiểm tra lịch sử đơn hàng trước khi thử lại để tránh đặt trùng."
        );
      } else {
        setError(
          "Chưa xác định được kết quả đặt hàng. Hãy kiểm tra lịch sử đơn hàng trước khi thử lại để tránh tạo đơn trùng."
        );
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  // ======================================
  // 5. TRẠNG THÁI LOADING
  // ======================================

  if (loading && successOrderId === null) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#f7f4ed] px-6 text-center">
        <div>
          <p className="mb-4 text-[10px] font-black uppercase tracking-[0.3em] text-[#792f3b]">
            FOOTBALL VINTAGE
          </p>

          <p className="font-serif text-2xl italic text-[#68635c]">
            Đang tải thông tin thanh toán...
          </p>
        </div>
      </div>
    );
  }

  // ======================================
  // 6. ĐẶT HÀNG THÀNH CÔNG
  // ======================================

  if (successOrderId !== null) {
    return (
      <div className="flex min-h-[75vh] flex-col items-center justify-center bg-[#f7f4ed] px-6 py-16 text-center text-[#1c1b19]">

        <div className="mb-8 flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#465743] bg-[#e8ede4]">
          <svg
            width="46"
            height="46"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#465743"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m5 12 5 5L20 7" />
          </svg>
        </div>

        <p className="mb-5 text-[11px] font-black uppercase tracking-[0.3em] text-[#792f3b]">
          FOOTBALL VINTAGE / ORDER CONFIRMED
        </p>

        <h1 className="font-serif text-4xl font-bold leading-tight sm:text-6xl">
          Thank you for
          <br />
          <span className="italic text-[#792f3b]">
            your order.
          </span>
        </h1>

        <p className="mt-7 max-w-lg text-sm leading-8 text-[#68635c]">
          Football Vintage đã tiếp nhận đơn hàng của bạn.
          Đơn hàng sẽ được xử lý theo phương thức
          thanh toán khi nhận hàng (COD).
        </p>

        <div className="mt-8 border border-[#d9d0c0] bg-[#fffdf9] px-9 py-6">
          <p className="mb-2 text-[10px] font-black uppercase tracking-[0.2em] text-[#857d73]">
            ORDER NUMBER
          </p>

          <p className="font-serif text-3xl font-bold text-[#792f3b]">
            #{successOrderId}
          </p>
        </div>

        <div className="mt-9 flex flex-wrap justify-center gap-4">
          <Link
            to="/orders"
            className="inline-flex items-center justify-center bg-[#792f3b] px-7 py-4 text-xs font-black uppercase tracking-wider text-white transition hover:bg-[#5f202e]"
          >
            Xem đơn hàng của tôi →
          </Link>

          <Link
            to="/products"
            className="inline-flex items-center justify-center border border-[#792f3b] px-7 py-4 text-xs font-black uppercase tracking-wider text-[#792f3b] transition hover:bg-[#792f3b] hover:text-white"
          >
            Tiếp tục mua sắm
          </Link>
        </div>
      </div>
    );
  }

  // ======================================
  // 7. DỮ LIỆU GIỎ HÀNG
  // ======================================

  const items = Array.isArray(cart?.items)
    ? cart.items
    : [];

  const totalQuantity = Number(
    cart?.totalQuantity || 0
  );

  const totalAmount = Number(
    cart?.totalAmount || 0
  );

  const hasItems = items.length > 0;

  // ======================================
  // 8. GIAO DIỆN CHECKOUT
  // ======================================

  return (
    <div className="min-h-screen bg-[#f7f4ed] text-[#1c1b19]">

      {/* THANH NHẬN DIỆN */}
      <div className="border-b border-[#d9d0c0] bg-[#ebe5da]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-6 py-4 lg:px-12">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#792f3b]">
            FOOTBALL VINTAGE / SECURE CHECKOUT
          </p>

          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#465743]">
            HERITAGE SPORTSWEAR
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-6 py-10 lg:px-12 lg:py-14">

        {/* BREADCRUMB */}
        <nav
          aria-label="Đường dẫn thanh toán"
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
            to="/cart"
            className="transition hover:text-[#792f3b]"
          >
            Giỏ hàng
          </Link>

          <span>/</span>

          <span className="font-semibold text-[#1c1b19]">
            Checkout
          </span>
        </nav>

        {/* PAGE HEADER */}
        <div className="mb-11 border-b border-[#d9d0c0] pb-9">
          <p className="mb-4 text-[10px] font-black uppercase tracking-[0.3em] text-[#792f3b]">
            FOOTBALL VINTAGE / CHECKOUT
          </p>

          <h1 className="font-serif text-5xl font-bold tracking-tight sm:text-6xl">
            Complete your{" "}
            <span className="italic text-[#792f3b]">
              order.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-8 text-[#68635c]">
            Hoàn tất thông tin nhận hàng và xác nhận
            đơn mua sắm tại Football Vintage.
          </p>
        </div>

        {/* THÔNG BÁO LỖI */}
        {error && (
          <div
            role="alert"
            className="mb-8 border-l-4 border-[#792f3b] bg-[#f1e4e3] p-5 text-sm leading-7 text-[#792f3b]"
          >
            {error}

            <Link
              to="/orders"
              className="ml-2 font-bold underline underline-offset-4"
            >
              Kiểm tra đơn hàng
            </Link>
          </div>
        )}

        {/* GIỎ HÀNG TRỐNG */}
        {!hasItems ? (
          <div className="border border-[#d9d0c0] bg-[#fffdf9] px-6 py-20 text-center">
            <p className="mb-4 text-[10px] font-black uppercase tracking-[0.25em] text-[#792f3b]">
              YOUR SHOPPING BAG
            </p>

            <h2 className="font-serif text-3xl font-bold italic">
              Nothing to checkout.
            </h2>

            <p className="mx-auto mt-5 max-w-md text-sm leading-8 text-[#68635c]">
              Hiện chưa có sản phẩm trong giỏ hàng.
              Hãy khám phá bộ sưu tập áo khoác,
              áo phông và polo của Football Vintage.
            </p>

            <Link
              to="/products"
              className="mt-8 inline-flex items-center gap-4 bg-[#792f3b] px-8 py-4 text-xs font-black uppercase text-white transition hover:bg-[#5f202e]"
            >
              EXPLORE COLLECTION →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">

            {/* =========================== */}
            {/* THÔNG TIN GIAO HÀNG */}
            {/* =========================== */}

            <section className="border border-[#d9d0c0] bg-[#fffdf9] p-6 sm:p-9">

              <p className="mb-3 text-[10px] font-black uppercase tracking-[0.2em] text-[#792f3b]">
                STEP 01 / DELIVERY
              </p>

              <h2 className="mb-8 font-serif text-3xl font-bold">
                Shipping{" "}
                <span className="italic text-[#792f3b]">
                  Details.
                </span>
              </h2>

              <form
                id="checkout-form"
                onSubmit={handleSubmit}
                className="space-y-7"
              >

                {/* HỌ TÊN */}
                <div>
                  <label
                    htmlFor="recipientName"
                    className="mb-3 block text-xs font-black uppercase tracking-[0.08em]"
                  >
                    Họ và tên người nhận *
                  </label>

                  <input
                    id="recipientName"
                    name="recipientName"
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={100}
                    disabled={submitting}
                    value={form.recipientName}
                    onChange={handleChange}
                    placeholder="Nhập họ tên người nhận"
                    className="w-full border border-[#d9d0c0] bg-[#f7f4ed] px-4 py-3.5 text-sm outline-none transition placeholder:text-[#a19a90] focus:border-[#792f3b] disabled:opacity-60"
                  />
                </div>

                {/* SỐ ĐIỆN THOẠI */}
                <div>
                  <label
                    htmlFor="phone"
                    className="mb-3 block text-xs font-black uppercase tracking-[0.08em]"
                  >
                    Số điện thoại *
                  </label>

                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    required
                    maxLength={20}
                    disabled={submitting}
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Ví dụ: 0912345678"
                    className="w-full border border-[#d9d0c0] bg-[#f7f4ed] px-4 py-3.5 text-sm outline-none transition placeholder:text-[#a19a90] focus:border-[#792f3b] disabled:opacity-60"
                  />
                </div>

                {/* ĐỊA CHỈ */}
                <div>
                  <label
                    htmlFor="shippingAddress"
                    className="mb-3 block text-xs font-black uppercase tracking-[0.08em]"
                  >
                    Địa chỉ giao hàng *
                  </label>

                  <textarea
                    id="shippingAddress"
                    name="shippingAddress"
                    required
                    rows={4}
                    maxLength={500}
                    disabled={submitting}
                    value={form.shippingAddress}
                    onChange={handleChange}
                    placeholder="Số nhà, đường, phường/xã, tỉnh/thành phố..."
                    className="w-full resize-y border border-[#d9d0c0] bg-[#f7f4ed] px-4 py-3.5 text-sm leading-7 outline-none transition placeholder:text-[#a19a90] focus:border-[#792f3b] disabled:opacity-60"
                  />
                </div>

                {/* GHI CHÚ */}
                <div>
                  <label
                    htmlFor="note"
                    className="mb-3 block text-xs font-black uppercase tracking-[0.08em]"
                  >
                    Ghi chú đơn hàng
                  </label>

                  <textarea
                    id="note"
                    name="note"
                    rows={3}
                    maxLength={500}
                    disabled={submitting}
                    value={form.note}
                    onChange={handleChange}
                    placeholder="Ví dụ: Giao hàng giờ hành chính (không bắt buộc)"
                    className="w-full resize-y border border-[#d9d0c0] bg-[#f7f4ed] px-4 py-3.5 text-sm leading-7 outline-none transition placeholder:text-[#a19a90] focus:border-[#792f3b] disabled:opacity-60"
                  />
                </div>

                {/* PHƯƠNG THỨC THANH TOÁN */}
                <div className="border-t border-[#d9d0c0] pt-8">

                  <p className="mb-3 text-[10px] font-black uppercase tracking-[0.2em] text-[#792f3b]">
                    STEP 02 / PAYMENT
                  </p>

                  <h3 className="mb-5 font-serif text-2xl font-bold">
                    Payment Method.
                  </h3>

                  <div className="flex items-start gap-4 border border-[#792f3b] bg-[#792f3b]/5 p-5">

                    <input
                      type="radio"
                      checked
                      readOnly
                      name="paymentMethod"
                      aria-label="Thanh toán khi nhận hàng"
                      className="mt-1 accent-[#792f3b]"
                    />

                    <div>
                      <p className="text-sm font-black text-[#1c1b19]">
                        Thanh toán khi nhận hàng (COD)
                      </p>

                      <p className="mt-2 text-xs leading-6 text-[#68635c]">
                        Thanh toán trực tiếp khi nhận
                        được đơn hàng của bạn.
                      </p>
                    </div>
                  </div>

                </div>

              </form>
            </section>

            {/* =========================== */}
            {/* TÓM TẮT ĐƠN HÀNG */}
            {/* =========================== */}

            <aside aria-label="Tóm tắt đơn hàng">

              <div className="sticky top-28 border border-[#d9d0c0] bg-[#fffdf9] p-6 sm:p-7">

                <p className="mb-3 text-[10px] font-black uppercase tracking-[0.2em] text-[#792f3b]">
                  STEP 03 / REVIEW
                </p>

                <h2 className="font-serif text-3xl font-bold">
                  Order{" "}
                  <span className="italic text-[#792f3b]">
                    Summary.
                  </span>
                </h2>

                {/* DANH SÁCH SẢN PHẨM */}
                <div className="mt-7 space-y-5 border-t border-[#d9d0c0] pt-6">

                  {items.map((item) => (
                    <div
                      key={item.cartItemId}
                      className="flex items-start gap-4 border-b border-[#d9d0c0] pb-5"
                    >
                      <Link
                        to={`/products/${item.productId}`}
                        className="shrink-0"
                        aria-label={`Xem ${item.productName}`}
                      >
                        <CheckoutProductImage item={item} />
                      </Link>

                      <div className="min-w-0 flex-1">

                        <Link
                          to={`/products/${item.productId}`}
                          className="font-serif text-sm font-bold leading-6 text-[#1c1b19] transition hover:text-[#792f3b]"
                        >
                          {item.productName}
                        </Link>

                        <p className="mt-2 text-xs text-[#857d73]">
                          Size: {item.size} · SL: {item.quantity}
                        </p>

                        <p className="mt-3 text-sm font-black text-[#792f3b]">
                          {formatPrice(item.subtotal)}
                        </p>

                      </div>
                    </div>
                  ))}

                </div>

                {/* TỔNG TIỀN */}
                <div className="mt-7 space-y-5 text-sm">

                  <div className="flex justify-between gap-3">
                    <span className="text-[#68635c]">
                      Số lượng sản phẩm
                    </span>
                    <span className="font-bold">
                      {totalQuantity}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-[#68635c]">
                      Tạm tính
                    </span>
                    <span className="font-bold">
                      {formatPrice(totalAmount)}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-[#68635c]">
                      Phí vận chuyển
                    </span>
                    <span className="text-xs text-[#857d73]">
                      Chưa tính
                    </span>
                  </div>

                </div>

                <div className="my-7 border-t border-[#d9d0c0]" />

                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-black">
                    Tổng tạm tính
                  </span>

                  <span className="text-2xl font-black text-[#792f3b]">
                    {formatPrice(totalAmount)}
                  </span>
                </div>

                <p className="mt-5 text-xs leading-6 text-[#857d73]">
                  Tổng tiền chính thức do Backend xác
                  nhận khi tạo đơn hàng. Phí vận chuyển,
                  nếu có, sẽ được xác định theo quy trình
                  thanh toán hiện tại.
                </p>

                {/* XÁC NHẬN ĐẶT HÀNG */}
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting || !hasItems}
                  className="mt-8 flex w-full items-center justify-center gap-3 bg-[#792f3b] px-5 py-4 text-xs font-black uppercase tracking-[0.1em] text-white transition hover:bg-[#5f202e] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting
                    ? "ĐANG XỬ LÝ ĐƠN HÀNG..."
                    : "PLACE ORDER / ĐẶT HÀNG"}

                  {!submitting && (
                    <span aria-hidden="true">→</span>
                  )}
                </button>

                <p className="mt-4 text-center text-xs text-[#857d73]">
                  Thanh toán khi nhận hàng (COD).
                </p>

                <Link
                  to="/cart"
                  className="mt-6 block text-center text-xs font-bold uppercase tracking-[0.1em] text-[#792f3b] transition hover:text-[#1c1b19]"
                >
                  ← QUAY LẠI GIỎ HÀNG
                </Link>

              </div>

              <div className="mt-5 border-l-[3px] border-[#792f3b] bg-[#ebe5da] px-6 py-5">
                <p className="font-serif text-lg italic">
                  Beyond the pitch.
                </p>

                <p className="mt-2 text-xs leading-6 text-[#68635c]">
                  Football Vintage / Heritage Sportswear.
                </p>
              </div>

            </aside>

          </div>
        )}
      </div>
    </div>
  );
}

export default Checkout;
