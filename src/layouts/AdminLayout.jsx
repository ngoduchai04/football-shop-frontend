
import { useEffect, useState } from "react";

import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { logoutUser } from "../services/authService";

// ======================================
// FOOTBALL VINTAGE - ADMIN MENU
// ======================================

const menuItems = [
  {
    name: "Dashboard",
    path: "/admin",
    icon: "▦",
    end: true,
  },
  {
    name: "Quản lý sản phẩm",
    path: "/admin/products",
    icon: "◈",
  },
  {
    name: "Quản lý đơn hàng",
    path: "/admin/orders",
    icon: "▤",
  },
  {
    name: "Quản lý người dùng",
    path: "/admin/users",
    icon: "♙",
  },
];

// ======================================
// ADMIN LAYOUT
// ======================================

function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] =
    useState(false);

  // ======================================
  // 1. ĐÓNG MENU KHI CHUYỂN TRANG
  // ======================================

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // ======================================
  // 2. KHÓA CUỘN NỀN KHI MỞ MOBILE MENU
  // ======================================

  useEffect(() => {
    if (!sidebarOpen) return;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow =
        previousOverflow;
    };
  }, [sidebarOpen]);

  // ======================================
  // 3. ĐÓNG MOBILE MENU BẰNG PHÍM ESC
  // ======================================

  useEffect(() => {
    if (!sidebarOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSidebarOpen(false);
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [sidebarOpen]);

  // ======================================
  // 4. ĐĂNG XUẤT
  // ======================================

  const handleLogout = () => {
    logoutUser();

    window.dispatchEvent(
      new Event("footballshop-auth-change")
    );

    setSidebarOpen(false);

    navigate("/login", {
      replace: true,
    });
  };

  // ======================================
  // 5. ĐÓNG SIDEBAR
  // ======================================

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  // ======================================
  // 6. GIAO DIỆN ADMIN
  // ======================================

  return (
    <div className="min-h-screen bg-[#f7f4ed] text-[#1c1b19]">

      {/* ================================= */}
      {/* ADMIN HEADER */}
      {/* ================================= */}

      <header className="sticky top-0 z-40 border-b border-[#d9d0c0] bg-[#f7f4ed]">

        {/* HERITAGE STRIPE */}
        <div className="flex h-[4px]">
          <div className="w-1/3 bg-[#792f3b]" />
          <div className="w-1/3 bg-[#d9d0c0]" />
          <div className="w-1/3 bg-[#465743]" />
        </div>

        <div className="flex h-[76px] items-center justify-between gap-4 px-5 lg:px-8">

          {/* ============================= */}
          {/* LOGO + MOBILE MENU */}
          {/* ============================= */}

          <div className="flex min-w-0 items-center gap-4">

            {/* MENU MOBILE */}
            <button
              type="button"
              onClick={() =>
                setSidebarOpen((previous) => !previous)
              }
              aria-label={
                sidebarOpen
                  ? "Đóng menu quản trị"
                  : "Mở menu quản trị"
              }
              aria-expanded={sidebarOpen}
              aria-controls="admin-sidebar"
              className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#d9d0c0] text-[#792f3b] transition hover:border-[#792f3b] lg:hidden"
            >
              {sidebarOpen ? (
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              ) : (
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>

            {/* FV BRAND */}
            <Link
              to="/admin"
              onClick={closeSidebar}
              className="flex min-w-0 items-center gap-3"
              aria-label="Football Vintage Admin - Dashboard"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#792f3b] bg-[#fffdf9]">
                <span className="text-sm font-black tracking-[0.12em] text-[#792f3b]">
                  FV
                </span>
              </div>

              <div className="min-w-0">

                <p className="hidden text-[9px] font-bold uppercase tracking-[0.24em] text-[#792f3b] sm:block">
                  Heritage Sportswear / Est. 2026
                </p>

                <div className="flex flex-wrap items-baseline gap-x-2">

                  <span className="text-sm font-black tracking-[0.08em] text-[#1c1b19] sm:text-lg">
                    FOOTBALL
                  </span>

                  <span className="text-sm font-black tracking-[0.08em] text-[#792f3b] sm:text-lg">
                    VINTAGE
                  </span>

                </div>

                <p className="mt-0.5 text-[9px] font-black uppercase tracking-[0.2em] text-[#465743]">
                  Admin Workspace
                </p>

              </div>
            </Link>

          </div>

          {/* ============================= */}
          {/* HEADER ACTIONS */}
          {/* ============================= */}

          <div className="flex shrink-0 items-center gap-3 sm:gap-5">

            <span className="hidden border-l-2 border-[#792f3b] pl-3 text-[10px] font-black uppercase tracking-[0.14em] text-[#68635c] md:block">
              Admin Panel
            </span>

            {/* VỀ CỬA HÀNG */}
            <Link
              to="/"
              className="hidden text-xs font-bold text-[#792f3b] transition hover:text-[#1c1b19] sm:block"
            >
              Xem cửa hàng ↗
            </Link>

            {/* ĐĂNG XUẤT */}
            <button
              type="button"
              onClick={handleLogout}
              className="border border-[#792f3b] px-3 py-2.5 text-[11px] font-black uppercase tracking-[0.04em] text-[#792f3b] transition hover:bg-[#792f3b] hover:text-white sm:px-5"
            >
              Đăng xuất
            </button>

          </div>

        </div>
      </header>

      {/* ================================= */}
      {/* ADMIN BODY */}
      {/* ================================= */}

      <div className="flex min-h-[calc(100vh-80px)]">

        {/* ================================= */}
        {/* MOBILE BACKDROP */}
        {/* ================================= */}

        {sidebarOpen && (
          <button
            type="button"
            aria-label="Đóng menu quản trị"
            onClick={closeSidebar}
            className="fixed inset-x-0 bottom-0 top-[80px] z-20 bg-black/45 lg:hidden"
          />
        )}

        {/* ================================= */}
        {/* SIDEBAR */}
        {/* ================================= */}

        <aside
          id="admin-sidebar"
          className={`fixed bottom-0 left-0 top-[80px] z-30 flex w-[280px] flex-col overflow-y-auto border-r border-[#d9d0c0] bg-[#ebe5da] transition-transform duration-300 lg:sticky lg:top-[80px] lg:h-[calc(100vh-80px)] lg:shrink-0 lg:translate-x-0 ${
            sidebarOpen
              ? "translate-x-0"
              : "-translate-x-full"
          }`}
        >

          {/* ============================= */}
          {/* WORKSPACE HEADER */}
          {/* ============================= */}

          <div className="border-b border-[#d9d0c0] px-6 py-8">

            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#792f3b]">
              MANAGEMENT
            </p>

            <h2 className="mt-4 font-serif text-2xl font-bold leading-tight text-[#1c1b19]">
              Admin
              <br />
              <span className="italic text-[#792f3b]">
                Workspace.
              </span>
            </h2>

            <p className="mt-4 text-xs leading-6 text-[#68635c]">
              Hệ thống quản trị Football Vintage Sportswear.
            </p>

          </div>

          {/* ============================= */}
          {/* MAIN NAVIGATION */}
          {/* ============================= */}

          <nav
            className="space-y-2 p-4"
            aria-label="Điều hướng quản trị"
          >

            <p className="mb-4 px-4 pt-3 text-[10px] font-black uppercase tracking-[0.2em] text-[#857d73]">
              STORE MANAGEMENT
            </p>

            {menuItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={closeSidebar}
                className={({ isActive }) =>
                  `group flex items-center gap-4 border-l-[3px] px-4 py-3.5 text-sm font-semibold transition ${
                    isActive
                      ? "border-[#792f3b] bg-[#792f3b] text-white"
                      : "border-transparent text-[#68635c] hover:border-[#792f3b] hover:bg-[#f7f4ed] hover:text-[#792f3b]"
                  }`
                }
              >
                <span
                  aria-hidden="true"
                  className="flex w-6 shrink-0 items-center justify-center text-xl"
                >
                  {item.icon}
                </span>

                <span>{item.name}</span>
              </NavLink>
            ))}

          </nav>

          {/* ============================= */}
          {/* RETURN TO SHOP */}
          {/* ============================= */}

          <div className="mx-4 mt-5 border-t border-[#d9d0c0] pt-5">

            <Link
              to="/"
              onClick={closeSidebar}
              className="flex items-center gap-3 px-4 py-3 text-xs font-bold text-[#792f3b] transition hover:bg-[#f7f4ed]"
            >
              <span aria-hidden="true">←</span>
              Về trang bán hàng
            </Link>

          </div>

          {/* ============================= */}
          {/* SIDEBAR FOOTER */}
          {/* ============================= */}

          <div className="mt-auto px-6 pb-7 pt-12">

            <div className="border-t border-[#d9d0c0] pt-6">

              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#792f3b]">
                FOOTBALL VINTAGE
              </p>

              <p className="mt-2 text-[10px] leading-5 text-[#857d73]">
                Heritage Sportswear
                <br />
                Admin Management System
              </p>

            </div>

          </div>

        </aside>

        {/* ================================= */}
        {/* ADMIN CONTENT */}
        {/* ================================= */}

        <main
          id="admin-content"
          className="min-w-0 flex-1 bg-[#f7f4ed] px-5 py-8 text-[#1c1b19] lg:px-9 lg:py-10"
        >
          <div className="mx-auto max-w-[1600px]">
            <Outlet />
          </div>
        </main>

      </div>

    </div>
  );
}

export default AdminLayout;
