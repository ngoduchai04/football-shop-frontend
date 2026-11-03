import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  getAdminUserById,
  lockAdminUser,
  unlockAdminUser,
} from "../../services/adminUserService";

// ======================================
// CHUẨN HÓA VAI TRÒ
// ======================================

const normalizeRole = (value) => {
  let role = value;

  if (Array.isArray(role)) {
    role = role[0];
  }

  if (typeof role === "object" && role !== null) {
    role = role.roleName ?? role.name ?? role.authority ?? role.role ?? "";
  }

  return String(role ?? "")
    .replace(/^ROLE_/i, "")
    .toUpperCase();
};

// ======================================
// CHUẨN HÓA TRẠNG THÁI
// ======================================

const normalizeActive = (user) => {
  const value = user.isActive ?? user.active ?? user.enabled;

  if (value === true || value === 1 || value === "1") {
    return true;
  }

  if (value === false || value === 0 || value === "0") {
    return false;
  }

  if (typeof value === "string") {
    const normalized = value.toLowerCase();

    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }

  if (typeof user.isLocked === "boolean") {
    return !user.isLocked;
  }

  if (typeof user.locked === "boolean") {
    return !user.locked;
  }

  return null;
};

// ======================================
// CHUẨN HÓA DỮ LIỆU USER
// ======================================

const normalizeUser = (data) => {
  const user = data?.user ?? data;

  if (!user || typeof user !== "object") {
    throw new Error("Dữ liệu người dùng không hợp lệ.");
  }

  const role = normalizeRole(
    user.role ?? user.roleName ?? user.authority ?? user.roles ?? "",
  );

  return {
    userId: user.userId ?? user.id,
    fullName:
      user.fullName ?? user.name ?? user.username ?? "Chưa có thông tin",
    email: user.email ?? "Chưa có thông tin",
    phone: user.phone ?? user.phoneNumber ?? null,
    role,
    active: normalizeActive(user),
    createdAt: user.createdAt ?? user.createdDate ?? null,
  };
};

const formatDate = (value) => {
  if (!value) return "Chưa có thông tin";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Chưa có thông tin"
    : date.toLocaleString("vi-VN");
};

const getStatusLabel = (active) => {
  if (active === true) return "Đang hoạt động";
  if (active === false) return "Đã khóa";
  return "Chưa xác định";
};

function AdminUserDetail() {
  const { id } = useParams();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // ======================================
  // 1. LẤY USER TỪ BACKEND
  // ======================================

  const fetchUser = useCallback(async () => {
    const response = await getAdminUserById(id);
    const normalized = normalizeUser(response);

    if (normalized.userId == null) {
      throw new Error("API không trả về User ID.");
    }

    return normalized;
  }, [id]);

  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        setLoading(true);
        setError("");
        setMessage("");

        const data = await fetchUser();

        if (active) {
          setUser(data);
        }
      } catch (err) {
        if (!active) return;

        console.error("Lỗi tải thông tin người dùng:", err);

        if (err.response?.status === 404) {
          setError("Không tìm thấy tài khoản.");
        } else if (
          err.response?.status === 401 ||
          err.response?.status === 403
        ) {
          setError("Bạn không có quyền xem tài khoản.");
        } else {
          setError("Không thể tải thông tin tài khoản.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadUser();

    return () => {
      active = false;
    };
  }, [fetchUser]);

  // ======================================
  // 2. KHÓA / MỞ KHÓA TÀI KHOẢN
  // ======================================

  const handleChangeStatus = async () => {
    if (!user || processing) return;

    // Không cho thao tác tài khoản ADMIN từ giao diện.
    // Backend vẫn phải kiểm tra quyền này.
    if (user.role !== "USER") {
      setError("Chỉ thực hiện khóa/mở khóa với tài khoản USER.");
      return;
    }

    if (user.active === null) {
      setError("Chưa xác định được trạng thái tài khoản từ Backend.");
      return;
    }

    const shouldLock = user.active === true;

    const actionName = shouldLock ? "KHÓA" : "MỞ KHÓA";

    const confirmed = window.confirm(
      `Bạn chắc chắn muốn ${actionName} tài khoản này?\n\n` +
        `User ID: ${user.userId}\n` +
        `Email: ${user.email}`,
    );

    if (!confirmed) return;

    try {
      setProcessing(true);
      setError("");
      setMessage("");

      if (shouldLock) {
        await lockAdminUser(user.userId);
      } else {
        await unlockAdminUser(user.userId);
      }

      // Đọc lại trạng thái chính thức từ Backend
      const updatedUser = await fetchUser();

      setUser(updatedUser);

      const expectedActive = !shouldLock;

      if (updatedUser.active === expectedActive) {
        setMessage(
          shouldLock
            ? "Khóa tài khoản thành công."
            : "Mở khóa tài khoản thành công.",
        );
      } else {
        setError(
          "Đã gửi yêu cầu nhưng trạng thái trả về chưa như mong đợi. " +
            "Hãy kiểm tra dữ liệu Backend.",
        );
      }
    } catch (err) {
      console.error("Lỗi thay đổi trạng thái:", err);

      const status = err.response?.status;

      if (status === 401 || status === 403) {
        setError("Bạn không có quyền thực hiện thao tác này.");
      } else if (status === 404) {
        setError("Không tìm thấy tài khoản.");
      } else if (status === 400 || status === 409) {
        setError(
          "Không thể thay đổi trạng thái tài khoản theo quy tắc Backend.",
        );
      } else {
        setError(
          "Chưa xác định được kết quả. " +
            "Hãy tải lại trang và kiểm tra trước khi thử lại.",
        );
      }
    } finally {
      setProcessing(false);
    }
  };

  // ======================================
  // 3. GIAO DIỆN VINTAGE
  // ======================================

  const pageFont = { fontFamily: '"Segoe UI", Arial, sans-serif' };
  const cardClass = "border border-[#d9d0c0] bg-[#fffdf9] p-6 sm:p-8";
  const sectionTitle =
    "text-xl font-bold tracking-normal text-[#1c1b19] sm:text-2xl";

  if (loading) {
    return (
      <div
        style={pageFont}
        className="flex min-h-[55vh] items-center justify-center bg-[#f7f4ed] px-4 text-base text-[#68635c]"
      >
        Đang tải thông tin tài khoản...
      </div>
    );
  }

  if (!user) {
    return (
      <div
        style={pageFont}
        className="min-h-[55vh] space-y-5 bg-[#f7f4ed] px-2 py-10 text-[#1c1b19]"
      >
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#792f3b]">
          FOOTBALL VINTAGE / ADMIN
        </p>
        <h1 className="text-3xl font-bold tracking-normal">
          Không thể hiển thị tài khoản
        </h1>
        <p
          role="alert"
          className="border-l-4 border-[#792f3b] bg-[#f1e4e3] p-4 text-sm text-[#792f3b]"
        >
          {error || "Không tìm thấy người dùng."}
        </p>
        <Link
          to="/admin/users"
          className="inline-block text-sm font-semibold text-[#792f3b] hover:underline"
        >
          ← Quay lại quản lý người dùng
        </Link>
      </div>
    );
  }

  const canManage = user.role === "USER" && user.active !== null;
  const isActive = user.active === true;
  const userInitials =
    String(user.fullName || "U")
      .trim()
      .split(/\s+/)
      .slice(-2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "U";

  const fields = [
    { label: "User ID", value: `#${user.userId}` },
    { label: "Họ và tên", value: user.fullName },
    { label: "Email", value: user.email, breakWord: true },
    { label: "Số điện thoại", value: user.phone || "Chưa có thông tin" },
    { label: "Ngày tạo", value: formatDate(user.createdAt) },
  ];

  return (
    <div
      style={pageFont}
      className="min-h-screen space-y-7 bg-[#f7f4ed] text-[#1c1b19]"
    >
      {/* ĐIỀU HƯỚNG VÀ TIÊU ĐỀ */}
      <section className="border-b border-[#d9d0c0] pb-7">
        <Link
          to="/admin/users"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#792f3b] transition hover:underline"
        >
          <span aria-hidden="true">←</span> Quay lại danh sách tài khoản
        </Link>
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-[#792f3b]">
          FOOTBALL VINTAGE / USER MANAGEMENT
        </p>
        <h1 className="text-3xl font-bold tracking-normal sm:text-4xl">
          Chi tiết tài khoản
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#68635c]">
          Xem thông tin và quản lý trạng thái người dùng #{user.userId}.
        </p>
      </section>

      {/* THÔNG BÁO */}
      {error && (
        <div
          role="alert"
          className="border-l-4 border-[#792f3b] bg-[#f1e4e3] px-5 py-4 text-sm leading-6 text-[#792f3b]"
        >
          {error}
        </div>
      )}
      {message && (
        <div
          role="status"
          className="border-l-4 border-[#465743] bg-[#e8ede4] px-5 py-4 text-sm leading-6 text-[#465743]"
        >
          ✓ {message}
        </div>
      )}

      {/* HỒ SƠ TÓM TẮT */}
      <section className={cardClass}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div
              aria-hidden="true"
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[#c8b2b5] bg-[#f1e4e3] text-xl font-bold text-[#792f3b]"
            >
              {userInitials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#857d73]">
                MEMBER PROFILE
              </p>
              <h2 className="mt-1 break-words text-xl font-bold tracking-normal sm:text-2xl">
                {user.fullName}
              </h2>
              <p className="mt-1 break-all text-sm text-[#68635c]">
                {user.email}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <span
              className={`inline-flex border px-3 py-1.5 text-xs font-bold ${user.role === "ADMIN" ? "border-[#c7a5aa] bg-[#f1e4e3] text-[#792f3b]" : "border-[#d9d0c0] bg-[#ebe5da] text-[#465743]"}`}
            >
              {user.role || "Chưa rõ"}
            </span>
            <span
              className={`inline-flex border px-3 py-1.5 text-xs font-bold ${user.active === true ? "border-[#a6b7a0] bg-[#e8ede4] text-[#465743]" : user.active === false ? "border-[#c7a5aa] bg-[#f1e4e3] text-[#792f3b]" : "border-[#d9d0c0] bg-[#ebe5da] text-[#68635c]"}`}
            >
              {getStatusLabel(user.active)}
            </span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* THÔNG TIN CHI TIẾT */}
        <section className={cardClass}>
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-[#792f3b]">
            01 / ACCOUNT DETAILS
          </p>
          <h2 className={sectionTitle}>Thông tin người dùng</h2>
          <p className="mt-2 text-sm leading-6 text-[#68635c]">
            Dữ liệu tài khoản hiện được cung cấp bởi Backend.
          </p>
          <div className="mt-7 grid gap-x-8 gap-y-7 border-t border-[#e4ded4] pt-7 sm:grid-cols-2">
            {fields.map((field) => (
              <div key={field.label} className="min-w-0">
                <p className="mb-2 text-sm text-[#68635c]">{field.label}</p>
                <p
                  className={`text-base font-semibold text-[#1c1b19] ${field.breakWord ? "break-all" : "break-words"}`}
                >
                  {field.value}
                </p>
              </div>
            ))}
            <div>
              <p className="mb-2 text-sm text-[#68635c]">Vai trò</p>
              <p className="text-base font-bold text-[#792f3b]">
                {user.role || "Chưa rõ"}
              </p>
            </div>
            <div>
              <p className="mb-2 text-sm text-[#68635c]">Trạng thái</p>
              <p
                className={`text-base font-semibold ${isActive ? "text-[#465743]" : user.active === false ? "text-[#792f3b]" : "text-[#68635c]"}`}
              >
                {getStatusLabel(user.active)}
              </p>
            </div>
          </div>
        </section>

        {/* THAO TÁC QUẢN TRỊ */}
        <aside className="space-y-6">
          <section className={cardClass}>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-[#792f3b]">
              02 / ACCOUNT CONTROL
            </p>
            <h2 className={sectionTitle}>Quản lý tài khoản</h2>
            <p className="mt-5 text-sm text-[#68635c]">
              Trạng thái hiện tại:{" "}
              <strong className="text-[#1c1b19]">
                {getStatusLabel(user.active)}
              </strong>
            </p>

            {user.role === "ADMIN" ? (
              <p className="mt-6 border border-[#d9d0c0] bg-[#f7f4ed] p-4 text-sm leading-7 text-[#68635c]">
                Không hỗ trợ khóa hoặc mở khóa tài khoản ADMIN từ giao diện này.
              </p>
            ) : (
              <>
                <p className="mt-4 text-sm leading-7 text-[#68635c]">
                  {user.active === true
                    ? "Khóa tài khoản sẽ ngăn khách hàng đăng nhập nếu Backend thực thi kiểm tra trạng thái."
                    : user.active === false
                      ? "Mở khóa để tài khoản có thể đăng nhập trở lại."
                      : "Chưa xác định được trạng thái tài khoản, không thể thao tác."}
                </p>
                <button
                  type="button"
                  onClick={handleChangeStatus}
                  disabled={!canManage || processing}
                  className={`mt-6 w-full px-5 py-3.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${isActive ? "border border-[#792f3b] bg-[#792f3b] text-white hover:bg-[#60242e]" : "border border-[#465743] bg-[#465743] text-white hover:bg-[#344334]"}`}
                >
                  {processing
                    ? "Đang xử lý..."
                    : isActive
                      ? "Khóa tài khoản"
                      : "Mở khóa tài khoản"}
                </button>
              </>
            )}
          </section>

          <section className={cardClass}>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-[#792f3b]">
              SECURITY NOTE
            </p>
            <h2 className="text-lg font-bold tracking-normal text-[#1c1b19]">
              Lưu ý bảo mật
            </h2>
            <p className="mt-4 text-sm leading-7 text-[#68635c]">
              Yêu cầu quản trị được gửi qua JWT đến Spring Boot. Backend cần
              kiểm tra quyền ADMIN và trạng thái tài khoản. Không dùng tài khoản
              quản trị để thử khóa.
            </p>
          </section>
        </aside>
      </div>

      <div className="border-t border-[#d9d0c0] pt-5 text-xs text-[#857d73]">
        FOOTBALL VINTAGE / ADMIN WORKSPACE
      </div>
    </div>
  );
}

export default AdminUserDetail;
