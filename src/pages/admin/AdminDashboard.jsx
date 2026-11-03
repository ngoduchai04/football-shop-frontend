import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getAdminDashboardStats } from "../../services/adminDashboardService";

// Football Vintage Dashboard: use a Vietnamese-capable system sans-serif font
// for Vietnamese headings to prevent broken diacritics in display serif fonts.
const vietnameseFont = {
  fontFamily: '"Segoe UI", Arial, "Noto Sans", sans-serif',
  letterSpacing: "normal",
  fontVariantLigatures: "normal",
};

const formatPrice = (value) => {
  if (value === null || value === undefined || value === "")
    return "Chưa có dữ liệu";
  const n = Number(value);
  if (!Number.isFinite(n)) return "Chưa có dữ liệu";
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(n);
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
  CANCELED: "Đã hủy",
};

const statusKey = (value) =>
  String(value ?? "")
    .trim()
    .toUpperCase();
const statusLabel = (value) =>
  STATUS_LABELS[statusKey(value)] || value || "Chưa rõ";
const statusClass = (value) => {
  const status = statusKey(value);
  if (status === "PENDING")
    return "border-[#c5a36c] bg-[#f5eddd] text-[#84602e]";
  if (["CONFIRMED", "PROCESSING"].includes(status))
    return "border-[#9caebc] bg-[#e7edf1] text-[#456078]";
  if (["SHIPPING", "SHIPPED"].includes(status))
    return "border-[#b6a8c8] bg-[#eee8f4] text-[#655079]";
  if (["COMPLETED", "DELIVERED"].includes(status))
    return "border-[#9fb19b] bg-[#e8ede4] text-[#465743]";
  if (["CANCELLED", "CANCELED"].includes(status))
    return "border-[#c7a5aa] bg-[#f1e4e3] text-[#792f3b]";
  return "border-[#d9d0c0] bg-[#ebe5da] text-[#68635c]";
};

const normalizeOrder = (data) => {
  const order = data?.order ?? data;
  if (!order || typeof order !== "object" || Array.isArray(order)) return null;
  return {
    orderId: order.orderId ?? order.id ?? null,
    recipientName:
      order.recipientName ??
      order.customerName ??
      order.receiverName ??
      order.fullName ??
      "Chưa có thông tin",
    orderDate:
      order.orderDate ??
      order.createdAt ??
      order.createdDate ??
      order.orderTime ??
      null,
    status: statusKey(order.orderStatus ?? order.status ?? "UNKNOWN"),
    totalAmount:
      order.totalAmount ??
      order.totalPrice ??
      order.grandTotal ??
      order.total ??
      null,
  };
};

const managementLinks = [
  {
    title: "Quản lý sản phẩm",
    description: "Quản lý Jackets, Tees & Polos, kích cỡ và tồn kho.",
    path: "/admin/products",
    icon: "◈",
  },
  {
    title: "Quản lý đơn hàng",
    description: "Theo dõi đơn hàng, cập nhật trạng thái, ẩn và khôi phục đơn.",
    path: "/admin/orders",
    icon: "▤",
  },
  {
    title: "Quản lý người dùng",
    description: "Theo dõi tài khoản, khóa và mở khóa người dùng.",
    path: "/admin/users",
    icon: "♙",
  },
];

function SectionHeading({ eyebrow, children }) {
  return (
    <div>
      <p className="mb-2 text-xs font-black uppercase tracking-[0.16em] text-[#792f3b]">
        {eyebrow}
      </p>
      <h2
        style={vietnameseFont}
        className="text-2xl font-bold leading-snug text-[#1c1b19] sm:text-3xl"
      >
        {children}
      </h2>
    </div>
  );
}

function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        setError("");
        const data = await getAdminDashboardStats();
        if (!data || typeof data !== "object" || Array.isArray(data)) {
          throw new Error("Dữ liệu Dashboard không hợp lệ.");
        }
        if (active) setStats(data);
      } catch (err) {
        if (!active) return;
        console.error("Lỗi tải Dashboard:", err);
        setError(
          err.response?.status === 401
            ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
            : err.response?.status === 403
              ? "Tài khoản không có quyền xem dữ liệu quản trị."
              : "Không thể tải thống kê. Vui lòng kiểm tra Backend.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleRefresh = async () => {
    if (refreshing || loading) return;
    try {
      setRefreshing(true);
      setError("");
      const data = await getAdminDashboardStats();
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("Dữ liệu Dashboard không hợp lệ.");
      }
      setStats(data);
    } catch (err) {
      console.error("Lỗi làm mới Dashboard:", err);
      setError(
        err.response?.status === 401
          ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
          : err.response?.status === 403
            ? "Tài khoản không có quyền xem dữ liệu quản trị."
            : "Không thể làm mới thống kê. Dữ liệu đang hiển thị có thể đã cũ.",
      );
    } finally {
      setRefreshing(false);
    }
  };

  const recentOrders = useMemo(() => {
    if (!Array.isArray(stats?.recentOrders)) return [];
    return stats.recentOrders
      .map(normalizeOrder)
      .filter(Boolean)
      .sort((a, b) => {
        const timeA = new Date(a.orderDate || 0).getTime();
        const timeB = new Date(b.orderDate || 0).getTime();
        const aSafe = Number.isFinite(timeA) ? timeA : 0;
        const bSafe = Number.isFinite(timeB) ? timeB : 0;
        return bSafe - aSafe || Number(b.orderId || 0) - Number(a.orderId || 0);
      })
      .slice(0, 5);
  }, [stats]);

  const statCards = [
    {
      label: "Sản phẩm đang bán",
      value: stats?.totalProducts ?? "—",
      description: "Sản phẩm đang hoạt động",
      to: "/admin/products",
      icon: "◈",
    },
    {
      label: "Tổng đơn hàng",
      value: stats?.totalOrders ?? "—",
      description: "Bao gồm đơn đã ẩn",
      to: "/admin/orders",
      icon: "▤",
    },
    {
      label: "Tổng tài khoản",
      value: stats?.totalUsers ?? "—",
      description: "Tài khoản trong hệ thống",
      to: "/admin/users",
      icon: "♙",
    },
    {
      label: "Giá trị đơn hoàn thành",
      value: formatPrice(stats?.completedRevenue),
      description: "Theo thống kê từ Backend",
      to: "/admin/orders",
      icon: "↗",
    },
  ];

  return (
    <div
      className="min-h-screen space-y-9 bg-[#f7f4ed] text-[#1c1b19]"
      style={{ fontFamily: '"Segoe UI", Arial, sans-serif' }}
    >
      <header className="flex flex-wrap items-end justify-between gap-5 border-b border-[#d9d0c0] pb-8">
        <div>
          <p className="mb-3 text-xs font-black uppercase tracking-[0.2em] text-[#792f3b]">
            FOOTBALL VINTAGE / ADMIN OVERVIEW
          </p>
          <h1
            className="text-3xl font-bold leading-tight sm:text-4xl"
            style={vietnameseFont}
          >
            Dashboard <span className="italic text-[#792f3b]">Overview.</span>
          </h1>
          <p className="mt-4 text-base text-[#68635c]">
            Tổng quan hoạt động kinh doanh của Football Vintage Sportswear.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading || refreshing}
          className="border border-[#792f3b] px-5 py-3 text-sm font-bold text-[#792f3b] transition hover:bg-[#792f3b] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {refreshing ? "Đang cập nhật..." : "↻ Làm mới dữ liệu"}
        </button>
      </header>

      {loading && (
        <div className="border border-[#d9d0c0] bg-[#fffdf9] p-10 text-center text-base text-[#68635c]">
          Đang tải số liệu Dashboard từ Backend...
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="border-l-4 border-[#792f3b] bg-[#f1e4e3] p-5 text-sm text-[#792f3b]"
        >
          {error}
        </div>
      )}

      {!loading && stats && (
        <>
          <section className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <SectionHeading eyebrow="STORE PERFORMANCE">
                Tổng quan cửa hàng
              </SectionHeading>
              <p className="text-sm text-[#857d73]">Dữ liệu từ SQL Server</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {statCards.map((card) => (
                <Link
                  key={card.label}
                  to={card.to}
                  className="group flex min-h-[220px] flex-col border border-[#d9d0c0] bg-[#fffdf9] p-6 transition hover:border-[#792f3b]"
                >
                  <span
                    className="mb-6 text-3xl text-[#792f3b]"
                    aria-hidden="true"
                  >
                    {card.icon}
                  </span>
                  <p className="text-sm font-semibold text-[#68635c]">
                    {card.label}
                  </p>
                  <p className="mt-3 break-words text-3xl font-extrabold text-[#792f3b]">
                    {card.value}
                  </p>
                  <p className="mt-3 text-sm text-[#857d73]">
                    {card.description}
                  </p>
                  <p className="mt-auto pt-5 text-sm font-bold text-[#792f3b] group-hover:underline">
                    Xem chi tiết →
                  </p>
                </Link>
              ))}
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            <Link
              to="/admin/orders"
              className="border border-[#d9d0c0] bg-[#fffdf9] p-7 hover:border-[#792f3b]"
            >
              <p className="text-xs font-bold uppercase tracking-widest text-[#84602e]">
                REQUIRES ATTENTION
              </p>
              <h2 style={vietnameseFont} className="mt-3 text-xl font-bold">
                Đơn hàng chờ xác nhận
              </h2>
              <p className="mt-5 text-4xl font-black text-[#84602e]">
                {stats.pendingOrders ?? 0}
              </p>
              <p className="mt-4 text-sm text-[#68635c]">
                Những đơn hàng cần Admin xử lý.
              </p>
            </Link>
            <Link
              to="/admin/orders"
              className="border border-[#d9d0c0] bg-[#fffdf9] p-7 hover:border-[#465743]"
            >
              <p className="text-xs font-bold uppercase tracking-widest text-[#465743]">
                COMPLETED ORDERS
              </p>
              <h2 style={vietnameseFont} className="mt-3 text-xl font-bold">
                Đơn hàng đã hoàn thành
              </h2>
              <p className="mt-5 text-4xl font-black text-[#465743]">
                {stats.completedOrders ?? 0}
              </p>
              <p className="mt-4 text-sm text-[#68635c]">
                Các đơn đã giao hoặc hoàn thành.
              </p>
            </Link>
          </section>

          <section className="overflow-hidden border border-[#d9d0c0] bg-[#fffdf9]">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d9d0c0] p-6">
              <div>
                <SectionHeading eyebrow="ORDER ACTIVITY">
                  Đơn hàng gần đây
                </SectionHeading>
                <p className="mt-3 text-base text-[#68635c]">
                  Năm đơn hàng gần nhất từ Backend.
                </p>
              </div>
              <Link
                to="/admin/orders"
                className="text-sm font-bold text-[#792f3b] hover:underline"
              >
                Xem tất cả →
              </Link>
            </div>
            {recentOrders.length === 0 ? (
              <div className="p-12 text-center text-base text-[#68635c]">
                Chưa có đơn hàng gần đây.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] text-left text-base">
                  <thead className="bg-[#ebe5da] text-sm font-bold uppercase text-[#68635c]">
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
                    {recentOrders.map((order, index) => (
                      <tr
                        key={order.orderId ?? index}
                        className="border-t border-[#e4ded4] hover:bg-[#f7f4ed]"
                      >
                        <td className="px-5 py-5 font-bold text-[#792f3b]">
                          #{order.orderId ?? "—"}
                        </td>
                        <td className="px-5 py-5 font-semibold">
                          {order.recipientName}
                        </td>
                        <td className="px-5 py-5 text-[#68635c]">
                          {formatDate(order.orderDate)}
                        </td>
                        <td className="px-5 py-5 font-bold">
                          {formatPrice(order.totalAmount)}
                        </td>
                        <td className="px-5 py-5">
                          <span
                            className={`inline-block whitespace-nowrap border px-3 py-2 text-sm font-semibold ${statusClass(order.status)}`}
                          >
                            {statusLabel(order.status)}
                          </span>
                        </td>
                        <td className="px-5 py-5 text-right">
                          {order.orderId != null ? (
                            <Link
                              to={`/admin/orders/${order.orderId}`}
                              className="font-bold text-[#792f3b] hover:underline"
                            >
                              Chi tiết →
                            </Link>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <section className="space-y-5">
        <SectionHeading eyebrow="MANAGEMENT TOOLS">
          Quản lý nhanh
        </SectionHeading>
        <p className="text-base text-[#68635c]">
          Truy cập các chức năng quản trị Football Vintage.
        </p>
        <div className="grid gap-4 lg:grid-cols-3">
          {managementLinks.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="group flex flex-col border border-[#d9d0c0] bg-[#fffdf9] p-7 hover:border-[#792f3b]"
            >
              <span className="text-3xl text-[#792f3b]" aria-hidden="true">
                {item.icon}
              </span>
              <h3 style={vietnameseFont} className="mt-5 text-xl font-bold">
                {item.title}
              </h3>
              <p className="mt-3 min-h-[56px] text-base leading-7 text-[#68635c]">
                {item.description}
              </p>
              <p className="mt-auto pt-5 text-sm font-bold text-[#792f3b] group-hover:underline">
                Truy cập →
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="border border-[#d9d0c0] bg-[#fffdf9] p-7">
        <SectionHeading eyebrow="SYSTEM INFORMATION">
          Thông tin hệ thống
        </SectionHeading>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Frontend", value: "React + Vite + Tailwind CSS" },
            { label: "Backend", value: "Spring Boot + Spring Security" },
            { label: "Database", value: "Microsoft SQL Server" },
            { label: "Xác thực", value: "JWT Bearer Token" },
          ].map((item) => (
            <div key={item.label}>
              <p className="mb-3 text-sm font-bold uppercase text-[#68635c]">
                {item.label}
              </p>
              <p className="text-base font-semibold leading-7">{item.value}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d9d0c0] pt-6 text-sm">
        <p className="font-bold uppercase tracking-wider text-[#792f3b]">
          FOOTBALL VINTAGE / ADMIN WORKSPACE
        </p>
        <p className="italic text-[#68635c]">
          Beyond the pitch. Beyond the game.
        </p>
      </footer>
    </div>
  );
}

export default AdminDashboard;
