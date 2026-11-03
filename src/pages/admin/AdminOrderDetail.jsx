import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  getAdminOrderById,
  updateAdminOrderStatus,
} from "../../services/adminOrderService";

// Football Vintage: dùng font sans hỗ trợ dấu tiếng Việt ở tất cả tiêu đề.
const vietnameseFont = { fontFamily: '"Segoe UI", Arial, sans-serif' };

const formatPrice = (value) => {
  if (value === null || value === undefined || value === "") {
    return "Chưa có thông tin";
  }
  const number = Number(value);
  if (!Number.isFinite(number)) return "Chưa có thông tin";
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(number);
};

const formatDate = (value) => {
  if (!value) return "Chưa có thông tin";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString("vi-VN");
};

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

const normalizeStatus = (value) =>
  String(value ?? "UNKNOWN")
    .trim()
    .toUpperCase();
const getStatusLabel = (value) =>
  STATUS_LABELS[normalizeStatus(value)] ?? String(value || "Chưa rõ");

const getStatusClass = (status) => {
  switch (normalizeStatus(status)) {
    case "PENDING":
      return "border-[#d9bb89] bg-[#f8f0df] text-[#84602e]";
    case "CONFIRMED":
    case "PROCESSING":
      return "border-[#9daeba] bg-[#eaf0f3] text-[#496375]";
    case "SHIPPING":
    case "SHIPPED":
      return "border-[#b9aac9] bg-[#f0ebf4] text-[#69547d]";
    case "COMPLETED":
    case "DELIVERED":
      return "border-[#9daf98] bg-[#e8eee6] text-[#465743]";
    case "CANCELLED":
      return "border-[#cba8af] bg-[#f5e9e9] text-[#792f3b]";
    default:
      return "border-[#d9d0c0] bg-[#eee8df] text-[#68635c]";
  }
};

// Chỉ đưa ra những bước chuyển trạng thái phù hợp với luồng xử lý đơn.
// Backend vẫn là nơi kiểm tra quyền và quyết định việc chuyển trạng thái.
const NEXT_STATUSES = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SHIPPING", "CANCELLED"],
  SHIPPING: ["COMPLETED"],
};

const pick = (source, ...keys) => {
  if (!source || typeof source !== "object") return undefined;
  for (const key of keys) {
    if (source[key] !== null && source[key] !== undefined) return source[key];
  }
  return undefined;
};

function normalizeOrder(data) {
  const rawOrder = data?.order ?? data;
  if (!rawOrder || typeof rawOrder !== "object" || Array.isArray(rawOrder)) {
    throw new Error("Dữ liệu đơn hàng không hợp lệ.");
  }

  const shipping = rawOrder.shippingInfo ?? rawOrder.shipping ?? {};
  // OrderDetailResponse của Backend thường có { order: {...}, items: [...] }.
  const rawItems =
    [data?.items, data?.orderItems, rawOrder.items, rawOrder.orderItems].find(
      Array.isArray,
    ) ?? [];

  const items = rawItems.map((item) => {
    const quantity = Number(pick(item, "quantity", "Quantity") ?? 0);
    const unitPrice = pick(item, "unitPrice", "UnitPrice", "price", "Price");
    const subtotal =
      pick(item, "subtotal", "Subtotal", "lineTotal", "LineTotal") ??
      (unitPrice != null ? Number(unitPrice) * quantity : null);

    return {
      orderItemId: pick(item, "orderItemId", "OrderItemId", "id"),
      productName:
        pick(item, "productName", "ProductName", "name") ?? "Sản phẩm",
      sku: pick(item, "sku", "SKU") ?? "",
      size: pick(item, "size", "Size") ?? "",
      imageUrl: pick(item, "imageUrl", "ImageUrl", "productImageUrl") ?? "",
      quantity,
      unitPrice,
      subtotal,
    };
  });

  const calculatedTotal =
    items.length > 0 &&
    items.every(
      (item) =>
        item.subtotal !== null && Number.isFinite(Number(item.subtotal)),
    )
      ? items.reduce((sum, item) => sum + Number(item.subtotal), 0)
      : null;

  return {
    orderId: pick(rawOrder, "orderId", "OrderId", "id"),
    orderCode: pick(rawOrder, "orderCode", "OrderCode") ?? "",
    orderDate: pick(
      rawOrder,
      "createdAt",
      "CreatedAt",
      "orderDate",
      "createdDate",
      "orderTime",
      "createdOn",
    ),
    status: normalizeStatus(
      pick(rawOrder, "orderStatus", "OrderStatus", "status", "Status"),
    ),
    recipientName:
      pick(
        rawOrder,
        "recipientName",
        "RecipientName",
        "receiverName",
        "customerName",
        "fullName",
      ) ?? pick(shipping, "recipientName", "fullName"),
    phone:
      pick(
        rawOrder,
        "phone",
        "Phone",
        "phoneNumber",
        "recipientPhone",
        "receiverPhone",
      ) ?? pick(shipping, "phone", "phoneNumber"),
    shippingAddress:
      pick(
        rawOrder,
        "shippingAddress",
        "ShippingAddress",
        "address",
        "deliveryAddress",
      ) ?? pick(shipping, "shippingAddress", "address"),
    note: pick(rawOrder, "note", "Note", "orderNote") ?? pick(shipping, "note"),
    paymentMethod:
      pick(rawOrder, "paymentMethod", "PaymentMethod") ?? "Chưa có thông tin",
    paymentStatus: pick(rawOrder, "paymentStatus", "PaymentStatus") ?? "",
    totalAmount:
      pick(
        rawOrder,
        "totalAmount",
        "TotalAmount",
        "totalPrice",
        "grandTotal",
        "total",
      ) ?? calculatedTotal,
    items,
  };
}

function OrderItemImage({ imageUrl, productName }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [imageUrl]);
  return (
    <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden border border-[#e4ded5] bg-[#f7f4ed] sm:h-28 sm:w-28">
      {imageUrl && !failed ? (
        <img
          src={imageUrl}
          alt={productName}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
        />
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 64 64"
          fill="none"
          className="h-12 w-12 text-[#aa9e90]"
        >
          <path
            d="m21 12 11 5 11-5 12 9-8 11-5-4v24H22V28l-5 4-8-11 12-9Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </div>
  );
}

function DetailField({ label, children }) {
  return (
    <div className="min-w-0">
      <p className="mb-2 text-xs font-medium text-[#857d73]">{label}</p>
      <div className="break-words text-sm font-semibold leading-6 text-[#1c1b19]">
        {children || "Chưa có thông tin"}
      </div>
    </div>
  );
}

function AdminOrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadOrder = useCallback(async () => {
    const data = await getAdminOrderById(id);
    const normalized = normalizeOrder(data);
    setOrder(normalized);
    setSelectedStatus(normalized.status);
    return normalized;
  }, [id]);

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      setLoading(true);
      setError("");
      setMessage("");
      setOrder(null);
      try {
        const data = await getAdminOrderById(id);
        const normalized = normalizeOrder(data);
        if (!active) return;
        setOrder(normalized);
        setSelectedStatus(normalized.status);
      } catch (err) {
        if (!active) return;
        console.error("Lỗi tải đơn hàng:", err);
        const status = err.response?.status;
        if (status === 401 || status === 403)
          setError("Bạn không có quyền xem đơn hàng.");
        else if (status === 404) setError("Không tìm thấy đơn hàng.");
        else
          setError(
            "Không thể tải chi tiết đơn hàng. Vui lòng kiểm tra Backend.",
          );
      } finally {
        if (active) setLoading(false);
      }
    }
    initialLoad();
    return () => {
      active = false;
    };
  }, [id]);

  const currentStatus = normalizeStatus(order?.status);
  const nextStatuses = NEXT_STATUSES[currentStatus] ?? [];
  const canSave = !saving && nextStatuses.includes(selectedStatus);

  const handleUpdateStatus = async () => {
    if (!order || !canSave) return;
    const confirmed = window.confirm(
      selectedStatus === "CANCELLED"
        ? `Xác nhận hủy đơn #${order.orderId}?\n\nBackend sẽ xử lý hoàn tồn kho theo nghiệp vụ hiện tại.`
        : `Cập nhật đơn #${order.orderId} sang “${getStatusLabel(selectedStatus)}”?`,
    );
    if (!confirmed) return;

    try {
      setSaving(true);
      setError("");
      setMessage("");
      await updateAdminOrderStatus(order.orderId, selectedStatus);
      await loadOrder();
      setMessage("Cập nhật trạng thái đơn hàng thành công.");
    } catch (err) {
      console.error("Lỗi cập nhật trạng thái:", err);
      const status = err.response?.status;
      if (status === 400 || status === 409) {
        setError(
          "Trạng thái không hợp lệ hoặc không được phép chuyển. Hãy làm mới đơn trước khi thử lại.",
        );
      } else if (status === 401 || status === 403) {
        setError("Bạn không có quyền cập nhật trạng thái đơn hàng.");
      } else {
        setError(
          "Chưa xác định được kết quả cập nhật. Hãy tải lại đơn để kiểm tra trước khi thao tác tiếp.",
        );
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div
        className="flex min-h-[55vh] items-center justify-center bg-[#f7f4ed] text-[#68635c]"
        style={vietnameseFont}
      >
        Đang tải chi tiết đơn hàng...
      </div>
    );
  }

  if (!order) {
    return (
      <div
        className="space-y-5 bg-[#f7f4ed] py-12 text-[#1c1b19]"
        style={vietnameseFont}
      >
        <h1 className="text-2xl font-bold">Không thể hiển thị đơn hàng</h1>
        <p role="alert" className="text-sm text-[#792f3b]">
          {error || "Không tìm thấy đơn hàng."}
        </p>
        <Link
          to="/admin/orders"
          className="text-sm font-bold text-[#792f3b] hover:underline"
        >
          ← Quay lại danh sách đơn hàng
        </Link>
      </div>
    );
  }

  return (
    <div
      className="space-y-7 bg-[#f7f4ed] text-[#1c1b19]"
      style={vietnameseFont}
    >
      <section className="border-b border-[#d9d0c0] pb-7">
        <Link
          to="/admin/orders"
          className="mb-5 inline-block text-sm font-semibold text-[#792f3b] hover:underline"
        >
          ← Quay lại danh sách đơn hàng
        </Link>
        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.15em] text-[#792f3b]">
          FOOTBALL VINTAGE / ORDER MANAGEMENT
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <h1
            className="text-3xl font-bold tracking-normal sm:text-4xl"
            style={vietnameseFont}
          >
            Đơn hàng #{order.orderId ?? id}
          </h1>
          <span
            className={`inline-flex border px-3 py-1.5 text-xs font-bold ${getStatusClass(currentStatus)}`}
          >
            {getStatusLabel(currentStatus)}
          </span>
        </div>
        <p className="mt-3 text-sm text-[#68635c]">
          Ngày đặt: {formatDate(order.orderDate)}
        </p>
        {order.orderCode && (
          <p className="mt-1 text-xs text-[#857d73]">
            Mã giao dịch: {order.orderCode}
          </p>
        )}
      </section>

      {error && (
        <div
          role="alert"
          className="border-l-4 border-[#792f3b] bg-[#f5e9e9] p-4 text-sm text-[#792f3b]"
        >
          {error}
        </div>
      )}
      {message && (
        <div
          role="status"
          className="border-l-4 border-[#465743] bg-[#e8eee6] p-4 text-sm text-[#465743]"
        >
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <section className="border border-[#d9d0c0] bg-[#fffdf9] p-5 sm:p-7">
            <h2
              className="mb-6 text-xl font-bold tracking-normal sm:text-2xl"
              style={vietnameseFont}
            >
              Thông tin đơn hàng
            </h2>
            <div className="grid gap-6 sm:grid-cols-2">
              <DetailField label="Mã đơn">#{order.orderId ?? id}</DetailField>
              <DetailField label="Ngày đặt">
                {formatDate(order.orderDate)}
              </DetailField>
              <DetailField label="Trạng thái">
                <span className="font-bold text-[#792f3b]">
                  {getStatusLabel(currentStatus)}
                </span>
              </DetailField>
              <DetailField label="Phương thức thanh toán">
                {order.paymentMethod}
              </DetailField>
              {order.paymentStatus && (
                <DetailField label="Trạng thái thanh toán">
                  {order.paymentStatus === "UNPAID"
                    ? "Chưa thanh toán"
                    : order.paymentStatus === "PAID"
                      ? "Đã thanh toán"
                      : order.paymentStatus}
                </DetailField>
              )}
            </div>
          </section>

          <section className="border border-[#d9d0c0] bg-[#fffdf9] p-5 sm:p-7">
            <h2
              className="mb-6 text-xl font-bold tracking-normal sm:text-2xl"
              style={vietnameseFont}
            >
              Thông tin giao hàng
            </h2>
            <div className="grid gap-6 sm:grid-cols-2">
              <DetailField label="Người nhận">
                {order.recipientName}
              </DetailField>
              <DetailField label="Số điện thoại">{order.phone}</DetailField>
              <div className="sm:col-span-2">
                <DetailField label="Địa chỉ nhận hàng">
                  {order.shippingAddress}
                </DetailField>
              </div>
              {order.note && (
                <div className="sm:col-span-2">
                  <DetailField label="Ghi chú">{order.note}</DetailField>
                </div>
              )}
            </div>
          </section>

          <section className="border border-[#d9d0c0] bg-[#fffdf9] p-5 sm:p-7">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <h2
                className="text-xl font-bold tracking-normal sm:text-2xl"
                style={vietnameseFont}
              >
                Sản phẩm đã đặt
              </h2>
              <span className="text-xs text-[#857d73]">
                {order.items.length} dòng sản phẩm
              </span>
            </div>
            {order.items.length === 0 ? (
              <p className="py-7 text-sm text-[#68635c]">
                Không có dữ liệu sản phẩm trong đơn hàng.
              </p>
            ) : (
              <div className="divide-y divide-[#e4ded5]">
                {order.items.map((item, index) => (
                  <div
                    key={item.orderItemId ?? `${item.sku}-${index}`}
                    className="flex flex-col gap-4 py-5 first:pt-0 last:pb-0 sm:flex-row"
                  >
                    <OrderItemImage
                      imageUrl={item.imageUrl}
                      productName={item.productName}
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words text-sm font-bold sm:text-base">
                        {item.productName}
                      </h3>
                      <p className="mt-2 text-xs leading-6 text-[#68635c]">
                        SKU: {item.sku || "—"}
                      </p>
                      <p className="text-xs leading-6 text-[#68635c]">
                        Size: {item.size || "—"}
                      </p>
                      <p className="text-xs leading-6 text-[#68635c]">
                        Số lượng: {item.quantity}
                      </p>
                      <p className="text-xs leading-6 text-[#68635c]">
                        Đơn giá: {formatPrice(item.unitPrice)}
                      </p>
                    </div>
                    <div className="shrink-0 text-sm font-bold text-[#792f3b] sm:text-right">
                      {formatPrice(item.subtotal)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="min-w-0 space-y-6">
          <section className="border border-[#d9d0c0] bg-[#fffdf9] p-5 sm:p-6">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#792f3b]">
              ORDER PROCESSING
            </p>
            <h2
              className="mb-5 text-xl font-bold tracking-normal"
              style={vietnameseFont}
            >
              Cập nhật trạng thái
            </h2>
            <p className="mb-5 text-sm text-[#68635c]">
              Hiện tại:{" "}
              <span className="font-bold text-[#792f3b]">
                {getStatusLabel(currentStatus)}
              </span>
            </p>

            {nextStatuses.length > 0 ? (
              <>
                <label
                  htmlFor="order-status"
                  className="mb-2 block text-sm font-semibold"
                >
                  Chọn trạng thái mới
                </label>
                <select
                  id="order-status"
                  value={selectedStatus}
                  onChange={(event) => setSelectedStatus(event.target.value)}
                  disabled={saving}
                  className="w-full border border-[#d9d0c0] bg-[#f7f4ed] px-3 py-3 text-sm text-[#1c1b19] outline-none focus:border-[#792f3b]"
                >
                  <option value={currentStatus}>— Chọn trạng thái —</option>
                  {nextStatuses.map((status) => (
                    <option value={status} key={status}>
                      {getStatusLabel(status)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleUpdateStatus}
                  disabled={!canSave}
                  className="mt-4 w-full bg-[#792f3b] px-4 py-3.5 text-sm font-bold text-white transition hover:bg-[#5e222c] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {saving ? "Đang cập nhật..." : "Lưu trạng thái"}
                </button>
              </>
            ) : (
              <div className="border border-[#d9d0c0] bg-[#f7f4ed] p-4 text-sm leading-6 text-[#68635c]">
                {currentStatus === "COMPLETED" ||
                currentStatus === "CANCELLED" ||
                currentStatus === "DELIVERED"
                  ? "Đơn hàng đã kết thúc, không thể cập nhật tiếp."
                  : "Không có bước chuyển trạng thái được cấu hình cho trạng thái hiện tại."}
              </div>
            )}
            <p className="mt-4 text-xs leading-6 text-[#857d73]">
              Thao tác được gửi đến Spring Boot. Backend kiểm tra trạng thái và
              xử lý tồn kho nếu đơn bị hủy.
            </p>
          </section>

          <section className="border border-[#d9d0c0] bg-[#fffdf9] p-5 sm:p-6">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#792f3b]">
              ORDER SUMMARY
            </p>
            <h2
              className="mb-5 text-xl font-bold tracking-normal"
              style={vietnameseFont}
            >
              Tổng kết đơn hàng
            </h2>
            <div className="flex flex-wrap items-end justify-between gap-3 border-t border-[#d9d0c0] pt-5">
              <span className="text-sm text-[#68635c]">Tổng thanh toán</span>
              <strong className="text-xl font-bold text-[#792f3b]">
                {formatPrice(order.totalAmount)}
              </strong>
            </div>
            <p className="mt-4 text-xs text-[#857d73]">
              Phương thức: {order.paymentMethod}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default AdminOrderDetail;
