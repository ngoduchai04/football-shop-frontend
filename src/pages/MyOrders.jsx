
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  getMyOrders,
  cancelOrder,
  hideOrder,
} from "../services/orderService";

import {
  isAuthenticated,
  logoutUser,
} from "../services/authService";

// ======================================
// FOOTBALL VINTAGE - TIỆN ÍCH
// ======================================

const formatPrice = (price) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(price || 0));

const getOrderStatus = (order) =>
  String(
    order.orderStatus ??
    order.status ??
    ""
  ).trim().toUpperCase();

const STATUS_LABELS = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  PROCESSING: "Đang xử lý",
  SHIPPING: "Đang giao hàng",
  SHIPPED: "Đang giao hàng",
  DELIVERED: "Đã giao hàng",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã hủy",
};

const getStatusText = (status) =>
  STATUS_LABELS[status] ||
  status ||
  "Chưa rõ";

const getStatusStyle = (status) => {
  if (status === "PENDING") {
    return "border-[#c5a36c] bg-[#f5eddd] text-[#84602e]";
  }

  if (
    status === "COMPLETED" ||
    status === "DELIVERED"
  ) {
    return "border-[#9fb19b] bg-[#e8ede4] text-[#465743]";
  }

  if (status === "CANCELLED") {
    return "border-[#c7a5aa] bg-[#f1e4e3] text-[#792f3b]";
  }

  return "border-[#d9d0c0] bg-[#ebe5da] text-[#68635c]";
};

const formatOrderDate = (order) => {
  const dateValue =
    order.orderDate || order.createdAt;

  if (!dateValue) {
    return "Chưa có thông tin";
  }

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return String(dateValue);
  }

  return date.toLocaleString("vi-VN");
};

// ======================================
// TRANG LỊCH SỬ ĐƠN HÀNG
// ======================================

function MyOrders() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const processingRef = useRef(false);

  // ======================================
  // 1. XỬ LÝ HẾT PHIÊN ĐĂNG NHẬP
  // ======================================

  const handleUnauthorized = useCallback(() => {
    logoutUser();

    window.dispatchEvent(
      new Event("footballshop-auth-change")
    );

    navigate("/login", {
      replace: true,
      state: {
        from: "/orders",
      },
    });
  }, [navigate]);

  // ======================================
  // 2. LẤY DANH SÁCH ĐƠN HÀNG
  // ======================================

  const fetchOrders = useCallback(async () => {
    if (!isAuthenticated()) {
      handleUnauthorized();
      return false;
    }

    try {
      const data = await getMyOrders();

      if (!Array.isArray(data)) {
        throw new Error(
          "Dữ liệu đơn hàng không hợp lệ."
        );
      }

      setOrders(data);
      return true;
    } catch (err) {
      console.error("Lỗi tải đơn hàng:", err);

      if (err.response?.status === 401) {
        handleUnauthorized();
        return false;
      }

      setError(
        "Không thể tải lịch sử đơn hàng."
      );

      return false;
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      await fetchOrders();

      if (active) {
        setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [fetchOrders]);

  // ======================================
  // 3. HỦY ĐƠN HÀNG
  // ======================================

  const handleCancel = async (order) => {
    if (
      processingRef.current ||
      getOrderStatus(order) !== "PENDING"
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Bạn có chắc muốn hủy đơn hàng #${order.orderId}?\n\nHành động này sẽ chuyển đơn sang trạng thái Đã hủy.`
    );

    if (!confirmed) return;

    try {
      processingRef.current = true;
      setProcessingId(order.orderId);
      setError("");
      setMessage("");

      await cancelOrder(order.orderId);

      await fetchOrders();

      setMessage(
        `Đã hủy đơn hàng #${order.orderId} thành công.`
      );
    } catch (err) {
      console.error("Lỗi hủy đơn:", err);

      const status = err.response?.status;

      if (status === 401) {
        handleUnauthorized();
        return;
      }

      if (status === 409) {
        setError(
          "Không thể hủy đơn. Trạng thái hoặc tồn kho đã thay đổi. Vui lòng tải lại."
        );
      } else if (status === 404) {
        setError(
          "Đơn hàng không tồn tại hoặc không thuộc tài khoản của bạn."
        );
      } else {
        setError(
          "Không thể hủy đơn hàng. Vui lòng thử lại."
        );
      }

      await fetchOrders();
    } finally {
      processingRef.current = false;
      setProcessingId(null);
    }
  };

  // ======================================
  // 4. ẨN ĐƠN HÀNG
  // ======================================

  const handleHide = async (order) => {
    if (processingRef.current) return;

    const status = getOrderStatus(order);

    if (
      ![
        "CANCELLED",
        "COMPLETED",
        "DELIVERED",
      ].includes(status)
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Ẩn đơn hàng #${order.orderId} khỏi lịch sử của bạn?\n\nĐơn hàng vẫn được lưu trong hệ thống để quản lý và đối soát.`
    );

    if (!confirmed) return;

    try {
      processingRef.current = true;
      setProcessingId(order.orderId);
      setError("");
      setMessage("");

      await hideOrder(order.orderId);

      await fetchOrders();

      setMessage(
        `Đã ẩn đơn hàng #${order.orderId} khỏi lịch sử.`
      );
    } catch (err) {
      console.error("Lỗi ẩn đơn:", err);

      const statusCode = err.response?.status;

      if (statusCode === 401) {
        handleUnauthorized();
        return;
      }

      if (statusCode === 409) {
        setError(
          "Đơn hàng không ở trạng thái có thể ẩn hoặc đã bị ẩn trước đó."
        );
      } else if (statusCode === 404) {
        setError(
          "Không tìm thấy đơn hàng cần ẩn."
        );
      } else {
        setError(
          "Không thể ẩn đơn hàng. Vui lòng thử lại."
        );
      }
    } finally {
      processingRef.current = false;
      setProcessingId(null);
    }
  };

  // ======================================
  // 5. GIAO DIỆN
  // ======================================

  return (
    <div className="min-h-screen bg-[#f7f4ed] text-[#1c1b19]">

      {/* THANH THƯƠNG HIỆU */}
      <div className="border-b border-[#d9d0c0] bg-[#ebe5da]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-6 py-4 lg:px-12">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#792f3b]">
            FOOTBALL VINTAGE / ORDER HISTORY
          </p>

          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#465743]">
            HERITAGE SPORTSWEAR
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-6 py-10 lg:px-12 lg:py-14">

        {/* BREADCRUMB */}
        <nav className="mb-10 flex flex-wrap gap-3 text-xs text-[#857d73]">
          <Link
            to="/"
            className="hover:text-[#792f3b]"
          >
            Trang chủ
          </Link>

          <span>/</span>

          <span className="font-semibold text-[#1c1b19]">
            Đơn hàng của tôi
          </span>
        </nav>

        {/* TIÊU ĐỀ */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5 border-b border-[#d9d0c0] pb-9">

          <div>
            <p className="mb-4 text-[10px] font-black uppercase tracking-[0.3em] text-[#792f3b]">
              YOUR ORDER ARCHIVE
            </p>

            <h1 className="font-serif text-5xl font-bold tracking-tight sm:text-6xl">
              My{" "}
              <span className="italic text-[#792f3b]">
                Orders.
              </span>
            </h1>

            <p className="mt-5 text-sm leading-7 text-[#68635c]">
              Theo dõi và quản lý đơn hàng đã đặt
              tại Football Vintage.
            </p>
          </div>

          <Link
            to="/products"
            className="text-xs font-black uppercase tracking-[0.1em] text-[#792f3b] hover:text-[#1c1b19]"
          >
            ← SHOP ALL
          </Link>
        </div>

        {/* THÔNG BÁO */}
        {error && (
          <div
            role="alert"
            className="mb-6 border-l-4 border-[#792f3b] bg-[#f1e4e3] p-5 text-sm text-[#792f3b]"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mb-6 border-l-4 border-[#465743] bg-[#e8ede4] p-5 text-sm text-[#465743]"
          >
            ✓ {message}
          </div>
        )}

        {/* LOADING */}
        {loading && (
          <p className="py-16 text-center font-serif text-2xl italic text-[#68635c]">
            Đang tải lịch sử đơn hàng...
          </p>
        )}

        {/* KHÔNG CÓ ĐƠN */}
        {!loading && !error && orders.length === 0 && (
          <div className="border border-[#d9d0c0] bg-[#fffdf9] px-6 py-20 text-center">

            <p className="mb-4 text-[10px] font-black uppercase tracking-[0.25em] text-[#792f3b]">
              FOOTBALL VINTAGE
            </p>

            <h2 className="font-serif text-3xl font-bold italic">
              No orders yet.
            </h2>

            <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-[#68635c]">
              Hiện chưa có đơn hàng nào trong lịch sử.
              Khám phá bộ sưu tập Jackets và Tees & Polos
              để bắt đầu mua sắm.
            </p>

            <Link
              to="/products"
              className="mt-8 inline-block bg-[#792f3b] px-7 py-4 text-xs font-black uppercase tracking-wider text-white transition hover:bg-[#5f202e]"
            >
              EXPLORE COLLECTION →
            </Link>
          </div>
        )}

        {/* DANH SÁCH ĐƠN HÀNG */}
        {!loading && orders.length > 0 && (
          <div className="space-y-5">

            <p className="mb-6 text-xs font-bold uppercase tracking-[0.12em] text-[#68635c]">
              {orders.length} đơn hàng trong lịch sử
            </p>

            {orders.map((order) => {
              const status = getOrderStatus(order);

              const canCancel =
                status === "PENDING";

              const canHide = [
                "CANCELLED",
                "COMPLETED",
                "DELIVERED",
              ].includes(status);

              const isProcessing =
                processingId === order.orderId;

              const anyProcessing =
                processingId !== null;

              return (
                <article
                  key={order.orderId}
                  className="border border-[#d9d0c0] bg-[#fffdf9] p-6 transition hover:border-[#792f3b]/40 sm:p-7"
                >
                  <div className="flex flex-col justify-between gap-7 lg:flex-row lg:items-center">

                    {/* THÔNG TIN */}
                    <div className="min-w-0">

                      <p className="mb-3 text-[10px] font-black uppercase tracking-[0.2em] text-[#792f3b]">
                        FOOTBALL VINTAGE / ORDER #{order.orderId}
                      </p>

                      <h2 className="font-serif text-2xl font-bold">
                        Đơn hàng #{order.orderId}
                      </h2>

                      <p className="mt-4 text-xs leading-6 text-[#68635c]">
                        Ngày đặt: {formatOrderDate(order)}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <span className="text-xs text-[#68635c]">
                          Trạng thái:
                        </span>

                        <span
                          className={`inline-flex border px-3 py-1.5 text-[11px] font-black ${getStatusStyle(status)}`}
                        >
                          {getStatusText(status)}
                        </span>
                      </div>

                      <p className="mt-3 text-xs text-[#68635c]">
                        Thanh toán:{" "}
                        <span className="font-bold text-[#1c1b19]">
                          {order.paymentMethod || "COD"}
                        </span>
                      </p>
                    </div>

                    {/* GIÁ VÀ NÚT */}
                    <div className="flex flex-col items-start gap-4 lg:items-end">

                      <div className="lg:text-right">
                        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[#857d73]">
                          TOTAL AMOUNT
                        </p>

                        <p className="text-2xl font-black text-[#792f3b]">
                          {formatPrice(order.totalAmount)}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2 lg:justify-end">

                        <Link
                          to={`/orders/${order.orderId}`}
                          className="inline-flex items-center justify-center border border-[#d9d0c0] px-4 py-3 text-xs font-bold text-[#1c1b19] transition hover:border-[#792f3b] hover:text-[#792f3b]"
                        >
                          Xem chi tiết →
                        </Link>

                        {canCancel && (
                          <button
                            type="button"
                            disabled={anyProcessing}
                            onClick={() =>
                              handleCancel(order)
                            }
                            className="border border-[#792f3b] px-4 py-3 text-xs font-bold text-[#792f3b] transition hover:bg-[#792f3b] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {isProcessing
                              ? "Đang xử lý..."
                              : "Hủy đơn"}
                          </button>
                        )}

                        {canHide && (
                          <button
                            type="button"
                            disabled={anyProcessing}
                            onClick={() =>
                              handleHide(order)
                            }
                            className="border border-[#d9d0c0] px-4 py-3 text-xs font-bold text-[#68635c] transition hover:border-[#792f3b] hover:text-[#792f3b] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {isProcessing
                              ? "Đang xử lý..."
                              : "Ẩn đơn"}
                          </button>
                        )}

                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
}

export default MyOrders;
