import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getAllAdminUsers } from "../../services/adminUserService";

// Giao diện quản trị Football Vintage.
// Giữ nguyên API và điều hướng sang trang chi tiết để quản lý tài khoản.
const normalizeRole = (role) => {
  const value = String(role ?? "").replace(/^ROLE_/i, "").toUpperCase();
  return value || "UNKNOWN";
};

function normalizeUser(user) {
  const roleValue =
    user.role ?? user.roleName ?? user.authority ?? user.roles?.[0] ?? "UNKNOWN";

  const role =
    typeof roleValue === "object" && roleValue !== null
      ? roleValue.name ?? roleValue.roleName ?? roleValue.authority ?? "UNKNOWN"
      : roleValue;

  const activeValue = user.isActive ?? user.active ?? user.enabled ?? null;
  let active = null;
  if (typeof activeValue === "boolean") active = activeValue;
  else if (activeValue === 1 || activeValue === "1") active = true;
  else if (activeValue === 0 || activeValue === "0") active = false;

  return {
    userId: user.userId ?? user.id,
    fullName: user.fullName ?? user.name ?? user.username ?? "Chưa có thông tin",
    email: user.email ?? "Chưa có email",
    role: normalizeRole(role),
    active,
  };
}

const getStatusLabel = (active) => {
  if (active === true) return "Đang hoạt động";
  if (active === false) return "Đã khóa";
  return "Chưa rõ";
};

const cardClass = "border border-[#d9d0c0] bg-[#fffdf9] p-6";
const controlClass =
  "w-full min-w-0 border border-[#d9d0c0] bg-[#fffdf9] px-4 py-3 text-sm text-[#1c1b19] outline-none transition focus:border-[#792f3b] focus:ring-1 focus:ring-[#792f3b]";

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    let active = true;

    async function fetchUsers() {
      try {
        setLoading(true);
        setError("");

        const data = await getAllAdminUsers();
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.users)
            ? data.users
            : Array.isArray(data?.content)
              ? data.content
              : null;

        if (!list) throw new Error("Cấu trúc danh sách người dùng không hợp lệ.");
        if (active) setUsers(list.map(normalizeUser));
      } catch (err) {
        if (!active) return;
        console.error("Lỗi tải người dùng:", err);
        const status = err.response?.status;
        if (status === 401) {
          setError("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
        } else if (status === 403) {
          setError("Bạn không có quyền truy cập danh sách người dùng.");
        } else {
          setError("Không thể tải danh sách người dùng. Vui lòng kiểm tra Backend.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchUsers();
    return () => { active = false; };
  }, []);

  const filteredUsers = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return users
      .filter((user) => {
        const matchesSearch =
          String(user.userId ?? "").includes(keyword) ||
          user.fullName.toLowerCase().includes(keyword) ||
          user.email.toLowerCase().includes(keyword);
        const matchesRole = roleFilter === "ALL" || user.role === roleFilter;
        const matchesStatus =
          statusFilter === "ALL" ||
          (statusFilter === "ACTIVE" && user.active === true) ||
          (statusFilter === "LOCKED" && user.active === false) ||
          (statusFilter === "UNKNOWN" && user.active === null);
        return matchesSearch && matchesRole && matchesStatus;
      })
      .sort((a, b) => Number(b.userId ?? 0) - Number(a.userId ?? 0));
  }, [users, search, roleFilter, statusFilter]);

  const activeCount = users.filter((user) => user.active === true).length;
  const lockedCount = users.filter((user) => user.active === false).length;
  const userCount = users.filter((user) => user.role === "USER").length;
  const showCounts = !loading && !error;

  return (
    <div
      className="min-h-screen space-y-8 bg-[#f7f4ed] text-[#1c1b19]"
      style={{ fontFamily: '"Segoe UI", Arial, sans-serif' }}
    >
      {/* PAGE HEADER */}
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-[#d9d0c0] pb-7">
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[#792f3b]">
            FOOTBALL VINTAGE / USER MANAGEMENT
          </p>
          <h1 className="text-3xl font-bold tracking-normal sm:text-4xl">
            Quản lý người dùng
          </h1>
          <p className="mt-3 text-sm leading-7 text-[#68635c]">
            Theo dõi tài khoản và quyền truy cập của khách hàng Football Vintage.
          </p>
        </div>
        <span className="border border-[#d9d0c0] bg-[#fffdf9] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-[#792f3b]">
          ADMIN WORKSPACE
        </span>
      </section>

      {/* SUMMARY CARDS */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Tổng tài khoản", value: users.length, tone: "text-[#792f3b]" },
          { label: "Tài khoản USER", value: userCount, tone: "text-[#792f3b]" },
          { label: "Đang hoạt động", value: activeCount, tone: "text-[#465743]" },
          { label: "Đã khóa", value: lockedCount, tone: "text-[#9c3543]" },
        ].map((item) => (
          <div key={item.label} className={cardClass}>
            <p className="text-sm font-medium text-[#68635c]">{item.label}</p>
            <p className={`mt-4 text-3xl font-bold ${item.tone}`}>
              {showCounts ? item.value : "—"}
            </p>
          </div>
        ))}
      </section>

      {/* SEARCH AND FILTERS */}
      <section className="border border-[#d9d0c0] bg-[#fffdf9] p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold tracking-normal">Tìm kiếm và bộ lọc</h2>
          <span className="text-xs text-[#857d73]">Lọc theo thông tin tài khoản</span>
        </div>
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_190px_190px]">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm tên, email hoặc User ID..."
            aria-label="Tìm kiếm tài khoản"
            className={controlClass}
          />
          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            aria-label="Lọc vai trò"
            className={controlClass}
          >
            <option value="ALL">Tất cả vai trò</option>
            <option value="USER">USER</option>
            <option value="ADMIN">ADMIN</option>
          </select>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Lọc trạng thái"
            className={controlClass}
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang hoạt động</option>
            <option value="LOCKED">Đã khóa</option>
            <option value="UNKNOWN">Chưa rõ</option>
          </select>
        </div>
      </section>

      {loading && (
        <div className="border border-[#d9d0c0] bg-[#fffdf9] p-12 text-center text-[#68635c]">
          Đang tải danh sách người dùng...
        </div>
      )}

      {!loading && error && (
        <div role="alert" className="border-l-4 border-[#792f3b] bg-[#f1e4e3] p-5 text-sm text-[#792f3b]">
          {error}
        </div>
      )}

      {!loading && !error && filteredUsers.length === 0 && (
        <section className="border border-[#d9d0c0] bg-[#fffdf9] p-12 text-center">
          <h2 className="text-xl font-bold tracking-normal">Không tìm thấy tài khoản</h2>
          <p className="mt-3 text-sm text-[#68635c]">Hãy thử thay đổi từ khóa hoặc bộ lọc.</p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setRoleFilter("ALL");
              setStatusFilter("ALL");
            }}
            className="mt-5 border border-[#792f3b] px-5 py-2.5 text-sm font-bold text-[#792f3b] hover:bg-[#792f3b] hover:text-white"
          >
            Xóa bộ lọc
          </button>
        </section>
      )}

      {/* USERS TABLE */}
      {!loading && !error && filteredUsers.length > 0 && (
        <section className="overflow-hidden border border-[#d9d0c0] bg-[#fffdf9]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9d0c0] px-5 py-5 sm:px-6">
            <h2 className="text-xl font-bold tracking-normal">Danh sách tài khoản</h2>
            <span className="text-sm text-[#68635c]">{filteredUsers.length} tài khoản</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] text-left text-sm">
              <thead className="bg-[#ebe5da] text-xs font-bold uppercase tracking-normal text-[#68635c]">
                <tr>
                  <th className="px-5 py-4">User ID</th>
                  <th className="px-5 py-4">Họ tên</th>
                  <th className="px-5 py-4">Email</th>
                  <th className="px-5 py-4">Vai trò</th>
                  <th className="px-5 py-4">Trạng thái</th>
                  <th className="px-5 py-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.userId} className="border-t border-[#e4ded4] transition hover:bg-[#f7f4ed]">
                    <td className="px-5 py-5 font-bold text-[#792f3b]">#{user.userId}</td>
                    <td className="px-5 py-5 font-semibold text-[#1c1b19]">{user.fullName}</td>
                    <td className="px-5 py-5 text-[#68635c]">{user.email}</td>
                    <td className="px-5 py-5">
                      <span className={`inline-block border px-3 py-1.5 text-xs font-bold ${
                        user.role === "ADMIN"
                          ? "border-[#c7a5aa] bg-[#f1e4e3] text-[#792f3b]"
                          : "border-[#d9d0c0] bg-[#f7f4ed] text-[#68635c]"
                      }`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-5 py-5">
                      <span className={`inline-block whitespace-nowrap border px-3 py-1.5 text-xs font-semibold ${
                        user.active === true
                          ? "border-[#9fb19b] bg-[#e8ede4] text-[#465743]"
                          : user.active === false
                            ? "border-[#c7a5aa] bg-[#f1e4e3] text-[#792f3b]"
                            : "border-[#d9d0c0] bg-[#f7f4ed] text-[#68635c]"
                      }`}>
                        {getStatusLabel(user.active)}
                      </span>
                    </td>
                    <td className="px-5 py-5 text-right">
                      <Link
                        to={`/admin/users/${user.userId}`}
                        className="whitespace-nowrap font-bold text-[#792f3b] hover:underline"
                      >
                        Xem chi tiết →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="border-l-2 border-[#792f3b] pl-4 text-xs leading-6 text-[#68635c]">
        Để xem thông tin và thực hiện khóa/mở khóa tài khoản, chọn “Xem chi tiết”.
        Trạng thái hiển thị được lấy trực tiếp từ API quản trị người dùng.
      </div>
    </div>
  );
}

export default AdminUsers;
