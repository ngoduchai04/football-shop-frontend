
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  getOrderById,
  cancelOrder,
  hideOrder,
} from "../services/orderService";

import {
  isAuthenticated,
  logoutUser,
} from "../services/authService";

// ======================================
// 1. HÀM HỖ TRỢ
// ======================================

const formatPrice = (value) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const pick = (object, ...keys) => {
  if (
    !object ||
    typeof object !== "object" ||
    Array.isArray(object)
  ) {
    return null;
  }

  const entries = Object.entries(object);

  for (const key of keys) {
    const normalizedKey = key
      .replace(/[_\s-]/g, "")
      .toLowerCase();

    const entry = entries.find(
      ([name]) =>
        name
          .replace(/[_\s-]/g, "")
          .toLowerCase() === normalizedKey
    );

    if (
      entry &&
      entry[1] !== null &&
      entry[1] !== undefined &&
      entry[1] !== ""
    ) {
      return entry[1];
    }
  }

  return null;
};

const firstValue = (...values) =>
  values.find(
    (value) =>
      value !== null &&
      value !== undefined &&
      value !== ""
  ) ?? null;

const objectValue = (value) =>
  value &&
  typeof value === "object" &&
  !Array.isArray(value)
    ? value
    : {};

const formatDate = (value) => {
  if (!value) return "Chưa có thông tin";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString("vi-VN");
};

const formatOptionalPrice = (value) => {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "Chưa có thông tin";
  }

  const amount = Number(value);

  return Number.isFinite(amount)
    ? formatPrice(amount)
    : "Chưa có thông tin";
};

// ======================================
// 2. TRẠNG THÁI ĐƠN HÀNG
// ======================================

const STATUS_LABELS = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  PROCESSING: "Đang xử lý",
  SHIPPING: "Đang giao hàng",
  SHIPPED: "Đang giao hàng",
  DELIVERED: "Đã giao hàng",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã hủy",
  CANCELED: "Đã hủy",
};

const normalizeStatus = (value) =>
  String(value ?? "").trim().toUpperCase();

const getStatusText = (value) => {
  const status = normalizeStatus(value);

  return (
    STATUS_LABELS[status] ||
    status ||
    "Chưa rõ"
  );
};

const getStatusStyle = (value) => {
  const status = normalizeStatus(value);

  if (status === "PENDING") {
    return "border-[#c5a36c] bg-[#f5eddd] text-[#84602e]";
  }

  if (
    status === "COMPLETED" ||
    status === "DELIVERED"
  ) {
    return "border-[#9fb19b] bg-[#e8ede4] text-[#465743]";
  }

  if (
    status === "CANCELLED" ||
    status === "CANCELED"
  ) {
    return "border-[#c7a5aa] bg-[#f1e4e3] text-[#792f3b]";
  }

  return "border-[#d9d0c0] bg-[#ebe5da] text-[#68635c]";
};

// ======================================
// 3. CHUẨN HÓA DỮ LIỆU API
// ======================================

function normalizeOrder(response) {
  if (
    !response ||
    typeof response !== "object" ||
    Array.isArray(response)
  ) {
    throw new Error(
      "Dữ liệu chi tiết đơn hàng không hợp lệ"
    );
  }

  // Hỗ trợ:
  // { order: {...}, items: [...] }
  // hoặc dữ liệu trực tiếp từ Backend.

  const header = objectValue(
    firstValue(
      pick(
        response,
        "order",
        "orderInfo",
        "orderDetail",
        "orderHeader"
      ),
      response
    )
  );

  const shipping = objectValue(
    firstValue(
      pick(
        header,
        "shippingInfo",
        "shipping",
        "deliveryInfo",
        "recipient"
      ),
      pick(
        response,
        "shippingInfo",
        "shipping",
        "deliveryInfo",
        "recipient"
      )
    )
  );

  const rawItems = firstValue(
    pick(
      response,
      "items",
      "orderItems",
      "details",
      "orderDetails"
    ),
    pick(
      header,
      "items",
      "orderItems",
      "details",
      "orderDetails"
    )
  );

  const items = Array.isArray(rawItems)
    ? rawItems
    : [];

  const readOrder = (...names) =>
    firstValue(
      pick(header, ...names),
      pick(response, ...names)
    );

  const readShipping = (...names) =>
    firstValue(
      pick(shipping, ...names),
      readOrder(...names)
    );

  const canCalculateTotal =
    items.length > 0 &&
    items.every((item) => {
      const subtotal = pick(
        item,
        "subtotal",
        "subTotal",
        "lineTotal",
        "totalPrice",
        "totalAmount"
      );

      const price = pick(
        item,
        "unitPrice",
        "price",
        "unitAmount"
      );

      const quantity = pick(
        item,
        "quantity",
        "qty"
      );

      return (
        subtotal !== null ||
        (price !== null && quantity !== null)
      );
    });

  const calculatedTotal = canCalculateTotal
    ? items.reduce((sum, item) => {
        const subtotal = pick(
          item,
          "subtotal",
          "subTotal",
          "lineTotal",
          "totalPrice",
          "totalAmount"
        );

        const price = pick(
          item,
          "unitPrice",
          "price",
          "unitAmount"
        );

        const quantity = pick(
          item,
          "quantity",
          "qty"
        );

        return (
          sum +
          Number(
            subtotal ??
              Number(price) * Number(quantity)
          )
        );
      }, 0)
    : null;

  return {
    orderId: readOrder("orderId", "id"),

    orderCode: readOrder(
      "orderCode",
      "code"
    ),

    orderDate: readOrder(
      "orderDate",
      "createdAt",
      "createdDate",
      "orderCreatedAt",
      "placedAt"
    ),

    status: readOrder(
      "orderStatus",
      "status",
      "statusName"
    ),

    paymentMethod: readOrder(
      "paymentMethod",
      "paymentType",
      "payment"
    ),

    paymentStatus: readOrder(
      "paymentStatus"
    ),

    recipientName: readShipping(
      "recipientName",
      "receiverName",
      "customerName",
      "fullName"
    ),

    phone: readShipping(
      "phone",
      "phoneNumber",
      "recipientPhone",
      "receiverPhone"
    ),

    shippingAddress: readShipping(
      "shippingAddress",
      "deliveryAddress",
      "address",
      "recipientAddress"
    ),

    note: readOrder(
      "note",
      "orderNote",
      "notes"
    ),

    totalAmount: firstValue(
      readOrder(
        "totalAmount",
        "totalPrice",
        "grandTotal",
        "total",
        "orderTotal"
      ),
      calculatedTotal
    ),

    items,
  };
}

// ======================================
// 4. COMPONENT ẢNH SẢN PHẨM
// ======================================

function OrderProductImage({
  imageUrl,
  productName,
}) {
  const [failedUrl, setFailedUrl] =
    useState("");

  const url = String(imageUrl || "").trim();

  const showImage =
    Boolean(url) && failedUrl !== url;

  return (
    <div className="flex h-28 w-24 shrink-0 items-center justify-center overflow-hidden bg-[#ede8df]">
      {showImage ? (
        <img
          src={url}
          alt={productName}
          loading="lazy"
          onError={() => setFailedUrl(url)}
          className="h-full w-full object-contain"
        />
      ) : (
        <svg
          width="48"
          height="48"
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
// 5. TRANG CHI TIẾT ĐƠN HÀNG
// ======================================

function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] =
    useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] =
    useState("");

  const processingRef = useRef(false);

  // ======================================
  // 6. XỬ LÝ HẾT HẠN ĐĂNG NHẬP
  // ======================================

  const handleUnauthorized = useCallback(() => {
    logoutUser();

    window.dispatchEvent(
      new Event("footballshop-auth-change")
    );

    navigate("/login", {
      replace: true,
      state: {
        from: `/orders/${id}`,
      },
    });
  }, [navigate, id]);

  // ======================================
  // 7. TẢI CHI TIẾT ĐƠN HÀNG
  // ======================================

  const fetchOrderDetail = useCallback(
    async () => {
      if (!isAuthenticated()) {
        handleUnauthorized();
        return null;
      }

      const response = await getOrderById(id);
      const normalized = normalizeOrder(response);

      setOrder(normalized);

      return normalized;
    },
    [id, handleUnauthorized]
  );

  useEffect(() => {
    let active = true;

    async function load() {
      if (!isAuthenticated()) {
        handleUnauthorized();
        return;
      }

      try {
        setLoading(true);
        setError("");
        setMessage("");
        setOrder(null);

        const response = await getOrderById(id);
        const normalized =
          normalizeOrder(response);

        if (active) {
          setOrder(normalized);
        }
      } catch (err) {
        if (!active) return;

        console.error(
          "Lỗi tải chi tiết đơn hàng:",
          err
        );

        const status = err.response?.status;

        if (status === 401) {
          handleUnauthorized();
          return;
        }

        setError(
          status === 403 || status === 404
            ? "Không tìm thấy đơn hàng hoặc bạn không có quyền xem đơn này."
            : "Không thể tải chi tiết đơn hàng."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [id, handleUnauthorized]);

  // ======================================
  // 8. HỦY ĐƠN HÀNG
  // ======================================

  const handleCancelOrder = async () => {
    if (
      processingRef.current ||
      normalizeStatus(order?.status) !==
        "PENDING"
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn hủy đơn hàng #${order.orderId ?? id}?\n\nĐơn sẽ được chuyển sang trạng thái Đã hủy.`
    );

    if (!confirmed) return;

    try {
      processingRef.current = true;
      setProcessing(true);

      setError("");
      setMessage("");

      await cancelOrder(id);

      await fetchOrderDetail();

      setMessage(
        "Đơn hàng đã được hủy thành công."
      );
    } catch (err) {
      console.error(
        "Lỗi hủy đơn hàng:",
        err
      );

      const status = err.response?.status;

      if (status === 401) {
        handleUnauthorized();
        return;
      }

      if (status === 409) {
        setError(
          "Không thể hủy đơn. Trạng thái hoặc tồn kho đã thay đổi. Vui lòng kiểm tra lại."
        );
      } else if (status === 404) {
        setError(
          "Không tìm thấy đơn hàng hoặc bạn không có quyền hủy."
        );
      } else {
        setError(
          "Không thể xác định kết quả hủy đơn. Vui lòng kiểm tra lại trạng thái đơn hàng."
        );
      }

      // Làm mới trạng thái sau lỗi để tránh
      // sử dụng dữ liệu đơn hàng cũ.
      try {
        await fetchOrderDetail();
      } catch {
        // Giữ thông báo lỗi ban đầu.
      }
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  };

  // ======================================
  // 9. ẨN ĐƠN HÀNG
  // ======================================

  const handleHideOrder = async () => {
    if (
      processingRef.current ||
      !order
    ) {
      return;
    }

    const status = normalizeStatus(
      order.status
    );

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
      `Ẩn đơn hàng #${order.orderId ?? id} khỏi lịch sử của bạn?\n\nĐơn hàng vẫn được lưu trong hệ thống để quản lý và đối soát.`
    );

    if (!confirmed) return;

    try {
      processingRef.current = true;
      setProcessing(true);

      setError("");
      setMessage("");

      await hideOrder(id);

      navigate("/orders", {
        replace: true,
      });
    } catch (err) {
      console.error(
        "Lỗi ẩn đơn hàng:",
        err
      );

      const statusCode =
        err.response?.status;

      if (statusCode === 401) {
        handleUnauthorized();
        return;
      }

      if (statusCode === 409) {
        setError(
          "Đơn hàng không thể ẩn hoặc đã được ẩn trước đó."
        );
      } else if (statusCode === 404) {
        setError(
          "Không tìm thấy đơn hàng."
        );
      } else {
        setError(
          "Không thể ẩn đơn hàng. Vui lòng thử lại."
        );
      }
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  };

  // ======================================
  // 10. TRẠNG THÁI LOADING
  // ======================================

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#f7f4ed] px-6 text-center">
        <div>
          <p className="mb-4 text-[10px] font-black uppercase tracking-[0.3em] text-[#792f3b]">
            FOOTBALL VINTAGE
          </p>

          <p className="font-serif text-2xl italic text-[#68635c]">
            Đang tải chi tiết đơn hàng...
          </p>
        </div>
      </div>
    );
  }

  // ======================================
  // 11. TRẠNG THÁI LỖI
  // ======================================

  if (!order) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center bg-[#f7f4ed] px-6 text-center text-[#1c1b19]">

        <p className="mb-5 text-[10px] font-black uppercase tracking-[0.3em] text-[#792f3b]">
          FOOTBALL VINTAGE
        </p>

        <h1 className="font-serif text-3xl font-bold">
          Không thể hiển thị đơn hàng
        </h1>

        <p className="mt-5 text-sm text-[#68635c]">
          {error || "Không tìm thấy đơn hàng."}
        </p>

        <Link
          to="/orders"
          className="mt-8 bg-[#792f3b] px-7 py-4 text-xs font-black uppercase text-white transition hover:bg-[#5f202e]"
        >
          ← Quay lại lịch sử đơn hàng
        </Link>
      </div>
    );
  }

  // ======================================
  // 12. DỮ LIỆU HIỂN THỊ
  // ======================================

  const items = order.items;

  const displayOrderId =
    order.orderId ?? id;

  const status = normalizeStatus(
    order.status
  );

  const canCancel =
    status === "PENDING";

  const canHide = [
    "CANCELLED",
    "COMPLETED",
    "DELIVERED",
  ].includes(status);

  // ======================================
  // 13. GIAO DIỆN FOOTBALL VINTAGE
  // ======================================

  return (
    <div className="min-h-screen bg-[#f7f4ed] text-[#1c1b19]">

      {/* BRAND STRIP */}
      <div className="border-b border-[#d9d0c0] bg-[#ebe5da]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-6 py-4 lg:px-12">

          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#792f3b]">
            FOOTBALL VINTAGE / ORDER DETAILS
          </p>

          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#465743]">
            HERITAGE SPORTSWEAR
          </p>

        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-6 py-10 lg:px-12 lg:py-14">

        {/* BREADCRUMB */}
        <nav
          aria-label="Đường dẫn đơn hàng"
          className="mb-10 flex flex-wrap gap-3 text-xs text-[#857d73]"
        >
          <Link
            to="/"
            className="hover:text-[#792f3b]"
          >
            Trang chủ
          </Link>

          <span>/</span>

          <Link
            to="/orders"
            className="hover:text-[#792f3b]"
          >
            Đơn hàng của tôi
          </Link>

          <span>/</span>

          <span className="font-semibold text-[#1c1b19]">
            Đơn hàng #{displayOrderId}
          </span>
        </nav>

        {/* PAGE HEADER */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6 border-b border-[#d9d0c0] pb-9">

          <div>
            <p className="mb-4 text-[10px] font-black uppercase tracking-[0.3em] text-[#792f3b]">
              YOUR ORDER / HERITAGE SPORTSWEAR
            </p>

            <h1 className="font-serif text-4xl font-bold tracking-tight sm:text-6xl">
              Order{" "}
              <span className="italic text-[#792f3b]">
                #{displayOrderId}.
              </span>
            </h1>

            <p className="mt-5 text-sm leading-7 text-[#68635c]">
              Theo dõi thông tin và trạng thái
              đơn hàng tại Football Vintage.
            </p>
          </div>

          <span
            className={`border px-4 py-2 text-xs font-black ${getStatusStyle(status)}`}
          >
            {getStatusText(status)}
          </span>
        </div>

        {/* THÔNG BÁO */}
        {error && (
          <div
            role="alert"
            className="mb-7 border-l-4 border-[#792f3b] bg-[#f1e4e3] p-5 text-sm text-[#792f3b]"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mb-7 border-l-4 border-[#465743] bg-[#e8ede4] p-5 text-sm font-semibold text-[#465743]"
          >
            ✓ {message}
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-9 lg:grid-cols-[minmax(0,1fr)_360px]">

          {/* CỘT TRÁI */}
          <div className="space-y-8">

            {/* THÔNG TIN ĐƠN */}
            <section className="border border-[#d9d0c0] bg-[#fffdf9] p-6 sm:p-8">

              <p className="mb-3 text-[10px] font-black uppercase tracking-[0.2em] text-[#792f3b]">
                01 / ORDER INFORMATION
              </p>

              <h2 className="mb-7 font-serif text-2xl font-bold">
                Order Details.
              </h2>

              <div className="grid gap-6 text-sm sm:grid-cols-2">

                <div>
                  <p className="mb-2 text-xs text-[#857d73]">
                    Mã đơn hàng
                  </p>

                  <p className="font-bold">
                    #{displayOrderId}
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-xs text-[#857d73]">
                    Ngày đặt
                  </p>

                  <p className="font-bold">
                    {formatDate(order.orderDate)}
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-xs text-[#857d73]">
                    Trạng thái
                  </p>

                  <p className="font-bold text-[#792f3b]">
                    {getStatusText(status)}
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-xs text-[#857d73]">
                    Phương thức thanh toán
                  </p>

                  <p className="font-bold">
                    {order.paymentMethod ||
                      "Chưa có thông tin"}
                  </p>
                </div>

              </div>

              {order.orderCode && (
                <div className="mt-7 border-t border-[#d9d0c0] pt-5">
                  <p className="mb-2 text-xs text-[#857d73]">
                    Mã giao dịch
                  </p>

                  <p className="break-all text-sm font-bold text-[#792f3b]">
                    {order.orderCode}
                  </p>
                </div>
              )}

            </section>

            {/* THÔNG TIN GIAO HÀNG */}
            <section className="border border-[#d9d0c0] bg-[#fffdf9] p-6 sm:p-8">

              <p className="mb-3 text-[10px] font-black uppercase tracking-[0.2em] text-[#792f3b]">
                02 / SHIPPING DETAILS
              </p>

              <h2 className="mb-7 font-serif text-2xl font-bold">
                Delivery Information.
              </h2>

              <div className="space-y-6 text-sm">

                <div>
                  <p className="mb-2 text-xs text-[#857d73]">
                    Người nhận
                  </p>

                  <p className="font-bold">
                    {order.recipientName ||
                      "Chưa có thông tin"}
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-xs text-[#857d73]">
                    Số điện thoại
                  </p>

                  <p className="font-bold">
                    {order.phone ||
                      "Chưa có thông tin"}
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-xs text-[#857d73]">
                    Địa chỉ giao hàng
                  </p>

                  <p className="whitespace-pre-line font-bold leading-7">
                    {order.shippingAddress ||
                      "Chưa có thông tin"}
                  </p>
                </div>

                {order.note && (
                  <div>
                    <p className="mb-2 text-xs text-[#857d73]">
                      Ghi chú đơn hàng
                    </p>

                    <p className="whitespace-pre-line leading-7">
                      {order.note}
                    </p>
                  </div>
                )}

              </div>
            </section>

            {/* DANH SÁCH SẢN PHẨM */}
            <section className="border border-[#d9d0c0] bg-[#fffdf9] p-6 sm:p-8">

              <p className="mb-3 text-[10px] font-black uppercase tracking-[0.2em] text-[#792f3b]">
                03 / PURCHASED ITEMS
              </p>

              <h2 className="mb-7 font-serif text-2xl font-bold">
                Your Pieces.
              </h2>

              {items.length === 0 ? (
                <p className="text-sm leading-7 text-[#68635c]">
                  API chưa trả về danh sách sản phẩm
                  thuộc đơn hàng này.
                </p>
              ) : (
                <div className="space-y-6">

                  {items.map((item, index) => {
                    const price = pick(
                      item,
                      "unitPrice",
                      "price",
                      "unitAmount"
                    );

                    const quantity = pick(
                      item,
                      "quantity",
                      "qty"
                    );

                    const subtotal = firstValue(
                      pick(
                        item,
                        "subtotal",
                        "subTotal",
                        "lineTotal",
                        "totalPrice",
                        "totalAmount"
                      ),
                      price !== null &&
                      quantity !== null
                        ? Number(price) *
                            Number(quantity)
                        : null
                    );

                    const name =
                      pick(
                        item,
                        "productName",
                        "name"
                      ) || "Sản phẩm";

                    const imageUrl = pick(
                      item,
                      "imageUrl",
                      "productImageUrl"
                    );

                    const size = pick(
                      item,
                      "size",
                      "variantSize"
                    );

                    const sku = pick(
                      item,
                      "sku",
                      "productSku"
                    );

                    return (
                      <article
                        key={
                          pick(
                            item,
                            "orderItemId",
                            "id"
                          ) ?? index
                        }
                        className="flex flex-col gap-5 border-b border-[#d9d0c0] pb-6 last:border-b-0 last:pb-0 sm:flex-row"
                      >

                        <OrderProductImage
                          imageUrl={imageUrl}
                          productName={name}
                        />

                        <div className="min-w-0 flex-1">

                          <p className="mb-2 text-[10px] font-black uppercase tracking-[0.16em] text-[#792f3b]">
                            FOOTBALL VINTAGE
                          </p>

                          <h3 className="font-serif text-lg font-bold">
                            {name}
                          </h3>

                          {sku && (
                            <p className="mt-2 break-all text-xs text-[#857d73]">
                              SKU: {sku}
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap gap-4 text-xs text-[#68635c]">

                            <span>
                              Size:{" "}
                              <strong className="text-[#1c1b19]">
                                {size || "—"}
                              </strong>
                            </span>

                            <span>
                              SL:{" "}
                              <strong className="text-[#1c1b19]">
                                {quantity ?? "—"}
                              </strong>
                            </span>

                          </div>

                          <p className="mt-3 text-xs text-[#68635c]">
                            Đơn giá:{" "}
                            {formatOptionalPrice(price)}
                          </p>
                        </div>

                        <div className="sm:text-right">
                          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[#857d73]">
                            SUBTOTAL
                          </p>

                          <p className="text-lg font-black text-[#792f3b]">
                            {formatOptionalPrice(subtotal)}
                          </p>
                        </div>

                      </article>
                    );
                  })}

                </div>
              )}

            </section>

          </div>

          {/* CỘT PHẢI */}
          <aside aria-label="Tổng kết đơn hàng">

            <div className="border border-[#d9d0c0] bg-[#fffdf9] p-7 lg:sticky lg:top-28">

              <p className="mb-3 text-[10px] font-black uppercase tracking-[0.2em] text-[#792f3b]">
                YOUR ORDER
              </p>

              <h2 className="font-serif text-3xl font-bold">
                Order{" "}
                <span className="italic text-[#792f3b]">
                  Summary.
                </span>
              </h2>

              <div className="mt-8 space-y-5 border-t border-[#d9d0c0] pt-7 text-sm">

                <div className="flex justify-between gap-4">

                  <span className="text-[#68635c]">
                    Thanh toán
                  </span>

                  <span className="font-bold">
                    {order.paymentMethod ||
                      "Chưa có thông tin"}
                  </span>
                </div>

                <div className="flex justify-between gap-4">

                  <span className="text-[#68635c]">
                    Trạng thái
                  </span>

                  <span className="text-right font-bold text-[#792f3b]">
                    {getStatusText(status)}
                  </span>
                </div>

                {order.paymentStatus && (
                  <div className="flex justify-between gap-4">

                    <span className="text-[#68635c]">
                      Thanh toán đơn hàng
                    </span>

                    <span className="font-bold">
                      {order.paymentStatus === "UNPAID"
                        ? "Chưa thanh toán"
                        : order.paymentStatus === "PAID"
                          ? "Đã thanh toán"
                          : order.paymentStatus}
                    </span>
                  </div>
                )}

              </div>

              <div className="my-7 border-t border-[#d9d0c0]" />

              <div className="flex items-start justify-between gap-4">

                <span className="text-sm font-black">
                  Tổng tiền đơn hàng
                </span>

                <span className="text-right text-2xl font-black text-[#792f3b]">
                  {formatOptionalPrice(
                    order.totalAmount
                  )}
                </span>
              </div>

              {/* HỦY ĐƠN */}
              {canCancel && (
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleCancelOrder}
                  className="mt-8 flex w-full items-center justify-center border border-[#792f3b] px-5 py-4 text-xs font-black uppercase tracking-[0.1em] text-[#792f3b] transition hover:bg-[#792f3b] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {processing
                    ? "ĐANG XỬ LÝ..."
                    : "HỦY ĐƠN HÀNG"}
                </button>
              )}

              {/* ẨN ĐƠN */}
              {canHide && (
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleHideOrder}
                  className="mt-4 flex w-full items-center justify-center border border-[#d9d0c0] px-5 py-4 text-xs font-bold uppercase tracking-[0.08em] text-[#68635c] transition hover:border-[#792f3b] hover:text-[#792f3b] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {processing
                    ? "ĐANG XỬ LÝ..."
                    : "ẨN ĐƠN KHỎI LỊCH SỬ"}
                </button>
              )}

              {/* TRẠNG THÁI ĐÃ HỦY */}
              {status === "CANCELLED" && (
                <p className="mt-5 text-center text-xs leading-6 text-[#792f3b]">
                  Đơn hàng này đã được hủy.
                </p>
              )}

              <Link
                to="/orders"
                className="mt-7 flex w-full items-center justify-center gap-3 bg-[#792f3b] px-5 py-4 text-xs font-black uppercase tracking-[0.08em] text-white transition hover:bg-[#5f202e]"
              >
                ← BACK TO MY ORDERS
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
      </div>
    </div>
  );
}

export default OrderDetail;
