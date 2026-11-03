import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";

import api from "../../services/api";

// ======================================
// FOOTBALL VINTAGE - ADMIN ORDERS
// ======================================

const formatPrice = (value) => {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "Chưa có thông tin";
  }

  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(amount);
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
  String(value || "")
    .trim()
    .toUpperCase();

const getStatusClass = (status) => {
  if (status === "PENDING") {
    return "border-[#c5a36c] bg-[#f5eddd] text-[#84602e]";
  }

  if (status === "CANCELLED") {
    return "border-[#c7a5aa] bg-[#f1e4e3] text-[#792f3b]";
  }

  if (status === "COMPLETED" || status === "DELIVERED") {
    return "border-[#a6b7a0] bg-[#e8ede4] text-[#465743]";
  }

  return "border-[#d9d0c0] bg-[#ebe5da] text-[#68635c]";
};

const canHideOrder = (status) =>
  ["CANCELLED", "COMPLETED", "DELIVERED"].includes(status);

const normalizeOrder = (data) => {
  const order = data.order || data;

  return {
    orderId: order.orderId ?? order.id,
    recipientName:
      order.recipientName ??
      order.customerName ??
      order.receiverName ??
      "Chưa có thông tin",
    orderDate: order.orderDate ?? order.createdAt ?? order.createdDate ?? null,
    status: normalizeStatus(order.orderStatus ?? order.status),
    totalAmount:
      order.totalAmount ?? order.totalPrice ?? order.grandTotal ?? null,
  };
};

// ======================================
// ADMIN ORDERS
// ======================================

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [hiddenIds, setHiddenIds] = useState(new Set());

  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [view, setView] = useState("visible");

  const processingRef = useRef(false);

  // ======================================
  // 1. TẢI TẤT CẢ ĐƠN VÀ DANH SÁCH ĐÃ ẨN
  // ======================================

  const fetchOrders = useCallback(async () => {
    try {
      setError("");

      // API mặc định vẫn trả tất cả đơn.
      // API view=hidden cho biết đơn nào
      // đã được Admin ẩn.
      const [allResponse, hiddenResponse] = await Promise.all([
        api.get("/api/admin/orders"),
        api.get("/api/admin/orders?view=hidden"),
      ]);

      const all = allResponse.data;
      const hidden = hiddenResponse.data;

      if (!Array.isArray(all) || !Array.isArray(hidden)) {
        throw new Error("Dữ liệu đơn hàng không hợp lệ.");
      }

      setOrders(all.map(normalizeOrder));

      setHiddenIds(
        new Set(hidden.map((order) => String((order.order || order).orderId))),
      );

      return true;
    } catch (err) {
      console.error("Lỗi tải danh sách đơn hàng:", err);

      const code = err.response?.status;

      if (code === 403) {
        setError("Tài khoản không có quyền quản trị đơn hàng.");
      } else if (code === 401) {
        setError("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
      } else {
        setError("Không thể tải đơn hàng. Hãy kiểm tra Backend và thử lại.");
      }

      return false;
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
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
  // 2. ẨN HOẶC KHÔI PHỤC ĐƠN
  // ======================================

  const handleVisibility = async (order, shouldHide) => {
    if (processingRef.current) return;

    const action = shouldHide ? "ẩn" : "khôi phục";

    const accepted = window.confirm(
      `Bạn có chắc muốn ${action} đơn hàng #${order.orderId}?\n\nThao tác này không xóa dữ liệu hoặc thay đổi trạng thái đơn hàng.`,
    );

    if (!accepted) return;

    try {
      processingRef.current = true;
      setProcessingId(order.orderId);
      setError("");
      setMessage("");

      const endpoint = shouldHide ? "hide" : "restore";

      await api.patch(`/api/admin/orders/${order.orderId}/${endpoint}`);

      const refreshed = await fetchOrders();

      if (refreshed) {
        setMessage(
          shouldHide
            ? `Đã ẩn đơn hàng #${order.orderId}.`
            : `Đã khôi phục đơn hàng #${order.orderId}.`,
        );
      }
    } catch (err) {
      console.error(`Lỗi ${action} đơn hàng:`, err);

      const status = err.response?.status;

      if (status === 409) {
        setError(
          "Trạng thái đơn đã thay đổi hoặc thao tác không được phép. Hãy làm mới danh sách.",
        );
      } else if (status === 401 || status === 403) {
        setError("Phiên đăng nhập hoặc quyền quản trị không hợp lệ.");
      } else {
        setError(`Không thể ${action} đơn hàng. Vui lòng thử lại.`);
      }
    } finally {
      processingRef.current = false;
      setProcessingId(null);
    }
  };

  // ======================================
  // 3. LỌC VÀ SẮP XẾP
  // ======================================

  const filteredOrders = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return orders
      .filter((order) => {
        const isHidden = hiddenIds.has(String(order.orderId));

        const matchesView =
          view === "all" || (view === "hidden" ? isHidden : !isHidden);

        const matchesSearch =
          String(order.orderId ?? "").includes(keyword) ||
          String(order.recipientName).toLowerCase().includes(keyword);

        const matchesStatus =
          statusFilter === "ALL" || order.status === statusFilter;

        return matchesView && matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        const dateA = new Date(a.orderDate || 0).getTime();
        const dateB = new Date(b.orderDate || 0).getTime();

        if (dateA !== dateB) {
          return dateB - dateA;
        }

        return Number(b.orderId) - Number(a.orderId);
      });
  }, [orders, hiddenIds, search, statusFilter, view]);

  const hiddenCount = orders.filter((order) =>
    hiddenIds.has(String(order.orderId)),
  ).length;

  const pendingCount = orders.filter(
    (order) => order.status === "PENDING",
  ).length;

  const completedCount = orders.filter((order) =>
    ["COMPLETED", "DELIVERED"].includes(order.status),
  ).length;

  // ======================================
  // 4. GIAO DIỆN
  // ======================================

  return (
    <div className="space-y-7 rounded-lg bg-[#f7f4ed] p-5 text-[#1c1b19] sm:p-8">
      {/* HEADER */}
      <section className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="mb-3 text-[10px] font-black uppercase tracking-[0.25em] text-[#792f3b]">
            FOOTBALL VINTAGE / ADMIN
          </p>

          <h1 className="font-serif text-3xl font-bold sm:text-4xl">
            Order <span className="italic text-[#792f3b]">Management.</span>
          </h1>

          <p className="mt-3 text-sm text-[#68635c]">
            Theo dõi, lưu trữ và quản lý đơn hàng của Football Vintage.
          </p>
        </div>

        <button
          type="button"
          disabled={processingId !== null}
          onClick={async () => {
            setLoading(true);
            setMessage("");
            await fetchOrders();
            setLoading(false);
          }}
          className="border border-[#792f3b] px-5 py-3 text-xs font-bold text-[#792f3b] hover:bg-[#792f3b] hover:text-white disabled:opacity-40"
        >
          ↻ Làm mới
        </button>
      </section>

      {/* THỐNG KÊ */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            title: "Tổng đơn",
            value: orders.length,
          },
          {
            title: "Chờ xác nhận",
            value: pendingCount,
          },
          {
            title: "Hoàn thành",
            value: completedCount,
          },
          {
            title: "Đã ẩn",
            value: hiddenCount,
          },
        ].map((stat) => (
          <div
            key={stat.title}
            className="border border-[#d9d0c0] bg-[#fffdf9] p-5"
          >
            <p className="text-xs text-[#68635c]">{stat.title}</p>

            <p className="mt-3 text-3xl font-black text-[#792f3b]">
              {loading ? "—" : stat.value}
            </p>
          </div>
        ))}
      </section>

      {/* TABS */}
      <section className="border border-[#d9d0c0] bg-[#fffdf9] p-5">
        <div className="mb-6 flex flex-wrap gap-3">
          {[
            {
              id: "visible",
              label: "Đang hiển thị",
            },
            {
              id: "hidden",
              label: "Đã ẩn",
            },
            {
              id: "all",
              label: "Tất cả",
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setView(tab.id)}
              aria-pressed={view === tab.id}
              className={`border px-4 py-2.5 text-xs font-bold transition ${
                view === tab.id
                  ? "border-[#792f3b] bg-[#792f3b] text-white"
                  : "border-[#d9d0c0] text-[#68635c] hover:border-[#792f3b]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 lg:flex-row">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm mã đơn hoặc người nhận..."
            aria-label="Tìm kiếm đơn hàng"
            className="min-w-0 flex-1 border border-[#d9d0c0] bg-[#f7f4ed] px-4 py-3 text-sm outline-none focus:border-[#792f3b]"
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Lọc trạng thái đơn"
            className="border border-[#d9d0c0] bg-[#f7f4ed] px-4 py-3 text-sm outline-none focus:border-[#792f3b]"
          >
            <option value="ALL">Tất cả trạng thái</option>

            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* THÔNG BÁO */}
      {error && (
        <div
          role="alert"
          className="border-l-4 border-[#792f3b] bg-[#f1e4e3] p-4 text-sm text-[#792f3b]"
        >
          {error}
        </div>
      )}

      {message && (
        <div
          role="status"
          className="border-l-4 border-[#465743] bg-[#e8ede4] p-4 text-sm text-[#465743]"
        >
          ✓ {message}
        </div>
      )}

      {/* BẢNG ĐƠN */}
      <section className="overflow-hidden border border-[#d9d0c0] bg-[#fffdf9]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9d0c0] p-5">
          <h2 className="font-serif text-xl font-bold">Danh sách đơn hàng</h2>

          <span className="text-xs text-[#68635c]">
            {filteredOrders.length} đơn hàng
          </span>
        </div>

        {loading ? (
          <p className="p-12 text-center text-[#68635c]">
            Đang tải danh sách đơn hàng...
          </p>
        ) : error ? (
          <p className="p-12 text-center text-[#68635c]">
            Vui lòng kiểm tra lỗi và làm mới.
          </p>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-serif text-2xl italic">
              Không có đơn hàng phù hợp.
            </p>

            <p className="mt-3 text-sm text-[#68635c]">
              Hãy thử thay đổi bộ lọc hoặc từ khóa.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-[#ebe5da] text-[11px] uppercase tracking-wider text-[#68635c]">
                <tr>
                  <th className="px-5 py-4">Mã đơn</th>
                  <th className="px-5 py-4">Người nhận</th>
                  <th className="px-5 py-4">Ngày đặt</th>
                  <th className="px-5 py-4">Tổng tiền</th>
                  <th className="px-5 py-4">Trạng thái</th>
                  <th className="px-5 py-4 text-right">Thao tác</th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders.map((order) => {
                  const isHidden = hiddenIds.has(String(order.orderId));

                  const processing = processingId === order.orderId;

                  return (
                    <tr
                      key={order.orderId}
                      className="border-t border-[#e4ded4] hover:bg-[#f7f4ed]"
                    >
                      <td className="px-5 py-5 font-black text-[#792f3b]">
                        #{order.orderId}
                      </td>

                      <td className="px-5 py-5 font-semibold">
                        {order.recipientName}
                      </td>

                      <td className="px-5 py-5 text-[#68635c]">
                        {formatDate(order.orderDate)}
                      </td>

                      <td className="px-5 py-5 font-black">
                        {formatPrice(order.totalAmount)}
                      </td>

                      <td className="px-5 py-5">
                        <div className="flex flex-col items-start gap-2">
                          <span
                            className={`whitespace-nowrap border px-3 py-1.5 text-xs font-bold ${getStatusClass(
                              order.status,
                            )}`}
                          >
                            {STATUS_LABELS[order.status] ||
                              order.status ||
                              "Chưa rõ"}
                          </span>

                          {isHidden && (
                            <span className="text-[10px] font-bold text-[#857d73]">
                              ĐÃ LƯU TRỮ
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-5 py-5">
                        <div className="flex flex-wrap justify-end gap-3">
                          <Link
                            to={`/admin/orders/${order.orderId}`}
                            className="text-xs font-bold text-[#1c1b19] hover:text-[#792f3b]"
                          >
                            Xem chi tiết
                          </Link>

                          {isHidden ? (
                            <button
                              type="button"
                              disabled={processingId !== null}
                              onClick={() => handleVisibility(order, false)}
                              className="text-xs font-bold text-[#465743] hover:underline disabled:opacity-40"
                            >
                              {processing ? "Đang xử lý..." : "Khôi phục"}
                            </button>
                          ) : canHideOrder(order.status) ? (
                            <button
                              type="button"
                              disabled={processingId !== null}
                              onClick={() => handleVisibility(order, true)}
                              className="text-xs font-bold text-[#792f3b] hover:underline disabled:opacity-40"
                            >
                              {processing ? "Đang xử lý..." : "Ẩn đơn"}
                            </button>
                          ) : (
                            <span
                              className="text-xs text-[#a19a90]"
                              title="Chỉ có thể ẩn đơn đã hủy hoặc hoàn thành"
                            >
                              Đang xử lý
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-xs leading-6 text-[#68635c]">
        Ẩn đơn chỉ thay đổi danh sách hiển thị trong trang quản trị. Đơn vẫn tồn
        tại trong SQL Server, giữ nguyên trạng thái và lịch sử thanh toán.
      </p>
    </div>
  );
}

export default AdminOrders;
