
import { useEffect, useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";

import api from "../services/api";

import {
  isAuthenticated,
  logoutUser,
} from "../services/authService";

function AdminRoute() {
  const navigate = useNavigate();

  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;

    async function checkAdminAccess() {
      if (!isAuthenticated()) {
        navigate("/login", {
          replace: true,
          state: { from: "/admin" },
        });
        return;
      }

      try {
        setChecking(true);
        setAllowed(false);
        setError("");

        // API này chỉ tài khoản ADMIN mới được truy cập.
        await api.get("/api/admin/orders");

        if (active) {
          setAllowed(true);
        }
      } catch (err) {
        if (!active) return;

        console.error("Kiểm tra quyền ADMIN thất bại:", err);

        const status = err.response?.status;

        if (status === 401) {
          logoutUser();

          navigate("/login", {
            replace: true,
            state: { from: "/admin" },
          });
          return;
        }

        if (status === 403) {
          setError(
            "Tài khoản của bạn không có quyền truy cập trang quản trị."
          );
        } else {
          setError(
            "Không thể xác minh quyền ADMIN. Vui lòng kiểm tra kết nối Backend."
          );
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }

    checkAdminAccess();

    return () => {
      active = false;
    };
  }, [navigate, retryCount]);

  // Đang xác minh quyền
  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0e0f10] px-6 text-white">
        <div className="text-center">
          <div className="mb-5 text-4xl">🔐</div>

          <h1 className="text-xl font-bold">
            Đang kiểm tra quyền quản trị...
          </h1>

          <p className="mt-3 text-sm text-gray-400">
            FootballShop đang xác minh tài khoản.
          </p>
        </div>
      </div>
    );
  }

  // Không có quyền hoặc lỗi kết nối
  if (!allowed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0e0f10] px-6 text-center text-white">

        <div className="mb-6 text-6xl">🔒</div>

        <h1 className="mb-4 text-3xl font-black uppercase">
          Không thể truy cập
        </h1>

        <p
          role="alert"
          className="mb-8 max-w-md text-sm leading-7 text-gray-400"
        >
          {error || "Bạn không có quyền truy cập trang này."}
        </p>

        <div className="flex flex-wrap justify-center gap-4">
          <Link
            to="/"
            className="bg-[#b6f36b] px-7 py-3 text-sm font-bold text-black transition hover:bg-white"
          >
            Về trang chủ
          </Link>

          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            className="border border-white/20 px-7 py-3 text-sm font-bold hover:border-[#b6f36b]"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  // Đã được Backend xác minh quyền ADMIN
  return <Outlet />;
}

export default AdminRoute;
