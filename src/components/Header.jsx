
import { useEffect, useRef, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import api from "../services/api";

// ======================================
// DANH MỤC FOOTBALL VINTAGE
// ======================================

const navItems = [
  {
    name: "SHOP ALL",
    path: "/products",
    category: null,
    sort: null,
  },
  {
    name: "JACKETS",
    path: "/products?category=1",
    category: "1",
    sort: null,
  },
  {
    name: "TEES & POLOS",
    path: "/products?category=2",
    category: "2",
    sort: null,
  },
  {
    name: "NEW DROPS",
    path: "/products?sort=newest",
    category: null,
    sort: "newest",
  },
];

// ======================================
// ĐỌC TÀI KHOẢN ĐANG ĐĂNG NHẬP
// ======================================

function getAccount() {
  const token = sessionStorage.getItem(
    "footballshop_token"
  );

  if (!token) return null;

  let saved = {};

  try {
    saved = JSON.parse(
      sessionStorage.getItem("footballshop_user") || "{}"
    );
  } catch {
    saved = {};
  }

  let claims = {};

  try {
    const payload = token.split(".")[1];

    const base64 = payload
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const bytes = atob(base64);

    const json = decodeURIComponent(
      Array.from(bytes, (character) =>
        "%" +
        character.charCodeAt(0)
          .toString(16)
          .padStart(2, "0")
      ).join("")
    );

    claims = JSON.parse(json);

    if (
      claims.exp &&
      claims.exp * 1000 <= Date.now()
    ) {
      return null;
    }
  } catch {
    claims = {};
  }

  return {
    fullName:
      saved.fullName ||
      claims.fullName ||
      claims.name ||
      "",

    email:
      saved.email ||
      claims.email ||
      claims.sub ||
      "",
  };
}

// ======================================
// HEADER
// ======================================

function Header() {
  const navigate = useNavigate();
  const location = useLocation();

  const [account, setAccount] = useState(getAccount);
  const [isAdmin, setIsAdmin] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const menuRef = useRef(null);

  // ======================================
  // XÁC ĐỊNH MENU ĐANG ĐƯỢC CHỌN
  // ======================================

  const isNavActive = (item) => {
    if (location.pathname !== "/products") {
      return false;
    }

    const params = new URLSearchParams(
      location.search
    );

    const category = params.get("category");
    const sort = params.get("sort");

    if (item.category) {
      return category === item.category;
    }

    if (item.sort) {
      return sort === item.sort && !category;
    }

    return !category && sort !== "newest";
  };

  // ======================================
  // ĐỒNG BỘ TÀI KHOẢN VÀ QUYỀN ADMIN
  // ======================================

  useEffect(() => {
    let mounted = true;
    let requestVersion = 0;

    const syncAccount = async () => {
      const version = ++requestVersion;

      const currentToken = sessionStorage.getItem(
        "footballshop_token"
      );

      const currentAccount = getAccount();

      if (mounted) {
        setAccount(currentAccount);
        setIsAdmin(false);
      }

      if (!currentAccount || !currentToken) {
        return;
      }

      try {
        // Giữ cách kiểm tra quyền ADMIN
        // đã hoạt động trong dự án.
        await api.get("/api/admin/orders");

        if (
          mounted &&
          version === requestVersion &&
          sessionStorage.getItem(
            "footballshop_token"
          ) === currentToken
        ) {
          setIsAdmin(true);
        }
      } catch {
        if (mounted && version === requestVersion) {
          setIsAdmin(false);
        }
      }
    };

    const closeMenuOutside = (event) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };

    syncAccount();

    window.addEventListener(
      "footballshop-auth-change",
      syncAccount
    );

    window.addEventListener("focus", syncAccount);
    window.addEventListener("storage", syncAccount);

    document.addEventListener(
      "mousedown",
      closeMenuOutside
    );

    return () => {
      mounted = false;
      requestVersion += 1;

      window.removeEventListener(
        "footballshop-auth-change",
        syncAccount
      );

      window.removeEventListener(
        "focus",
        syncAccount
      );

      window.removeEventListener(
        "storage",
        syncAccount
      );

      document.removeEventListener(
        "mousedown",
        closeMenuOutside
      );
    };
  }, []);

  // ======================================
  // ĐĂNG XUẤT
  // ======================================

  const handleLogout = () => {
    sessionStorage.removeItem(
      "footballshop_token"
    );

    sessionStorage.removeItem(
      "footballshop_user"
    );

    setAccount(null);
    setIsAdmin(false);
    setMenuOpen(false);

    window.dispatchEvent(
      new Event("footballshop-auth-change")
    );

    navigate("/login", {
      replace: true,
    });
  };

  const closeMenu = () => {
    setMenuOpen(false);
  };

  // ======================================
  // GIAO DIỆN HEADER
  // ======================================

  return (
    <header className="sticky top-0 z-50 border-b border-[#d9d0c0] bg-[#f7f4ed] text-[#1c1b19]">

      {/* SỌC MÀU HERITAGE */}
      <div className="flex h-[4px] w-full">
        <div className="w-1/3 bg-[#792f3b]" />
        <div className="w-1/3 bg-[#f7f4ed]" />
        <div className="w-1/3 bg-[#465743]" />
      </div>

      <div className="mx-auto flex min-h-[82px] max-w-[1440px] items-center justify-between gap-5 px-5 lg:px-12">

        {/* LOGO FV */}
        <Link
          to="/"
          className="flex shrink-0 items-center gap-4"
          aria-label="Football Vintage - Trang chủ"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#792f3b] bg-[#fbf8f2]">
            <span className="text-[15px] font-black tracking-[0.18em] text-[#792f3b]">
              FV
            </span>
          </div>

          <div className="leading-none">
            <p className="hidden text-[10px] font-bold uppercase tracking-[0.28em] text-[#792f3b] sm:block">
              Heritage Sportswear / Est. 2026
            </p>

            <div className="mt-1 flex flex-col gap-1 sm:flex-row sm:items-end sm:gap-2">
              <span className="text-[18px] font-black tracking-[0.12em] sm:text-[20px]">
                FOOTBALL
              </span>

              <span className="text-[18px] font-black tracking-[0.12em] text-[#792f3b] sm:text-[20px]">
                VINTAGE
              </span>
            </div>
          </div>
        </Link>

        {/* MENU CHÍNH */}
        <nav
          className="hidden items-center gap-6 lg:flex xl:gap-8"
          aria-label="Danh mục mua sắm"
        >
          {navItems.map((item) => {
            const active = isNavActive(item);

            return (
              <Link
                key={item.name}
                to={item.path}
                aria-current={active ? "page" : undefined}
                className={`border-b-2 py-2 text-[12px] font-bold uppercase tracking-[0.04em] transition xl:text-[13px] ${
                  active
                    ? "border-[#792f3b] text-[#792f3b]"
                    : "border-transparent text-[#1c1b19] hover:border-[#792f3b] hover:text-[#792f3b]"
                }`}
              >
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* ICONS */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-4">

          {/* TÌM KIẾM */}
          <Link
            to="/products"
            aria-label="Tìm kiếm sản phẩm"
            title="Tìm kiếm"
            className="flex h-10 w-10 items-center justify-center transition hover:text-[#792f3b]"
          >
            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
          </Link>

          {/* MENU TÀI KHOẢN */}
          <div
            ref={menuRef}
            className="relative"
            onMouseEnter={() => {
              setAccount(getAccount());
              setMenuOpen(true);
            }}
            onMouseLeave={() => setMenuOpen(false)}
          >
            <button
              type="button"
              aria-label="Tài khoản"
              aria-haspopup="true"
              aria-expanded={menuOpen}
              onClick={() => {
                setAccount(getAccount());
                setMenuOpen((previous) => !previous);
              }}
              className={`flex h-10 w-10 items-center justify-center rounded-full border transition ${
                menuOpen
                  ? "border-[#792f3b] bg-[#792f3b] text-white"
                  : "border-[#d9d0c0] hover:border-[#792f3b] hover:text-[#792f3b]"
              }`}
            >
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
              </svg>
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-full w-[300px] max-w-[calc(100vw-24px)] pt-3">

                <div className="overflow-hidden rounded-lg border border-[#d9d0c0] bg-[#f7f4ed] shadow-[0_18px_55px_rgba(0,0,0,0.2)]">

                  {account ? (
                    <>
                      {/* THÔNG TIN NGƯỜI DÙNG */}
                      <div className="border-b border-[#d9d0c0] p-5">

                        <p className="mb-3 text-[10px] font-black uppercase tracking-[0.22em] text-[#792f3b]">
                          My Account
                        </p>

                        <p className="font-bold">
                          {account.fullName ||
                            "Tài khoản Football Vintage"}
                        </p>

                        <p className="mt-2 break-all text-xs text-[#68635c]">
                          {account.email ||
                            "Chưa có thông tin email"}
                        </p>

                        {isAdmin && (
                          <span className="mt-3 inline-block border border-[#792f3b] bg-[#792f3b]/10 px-3 py-1 text-[11px] font-bold text-[#792f3b]">
                            ADMIN
                          </span>
                        )}
                      </div>

                      {/* ĐIỀU HƯỚNG TÀI KHOẢN */}
                      <div className="p-2 text-sm">

                        <Link
                          to="/orders"
                          onClick={closeMenu}
                          className="block rounded px-4 py-3 transition hover:bg-[#e9e1d5] hover:text-[#792f3b]"
                        >
                          Đơn hàng của tôi
                        </Link>

                        {isAdmin && (
                          <Link
                            to="/admin"
                            onClick={closeMenu}
                            className="my-1 block rounded bg-[#792f3b] px-4 py-3 font-bold text-white transition hover:bg-[#5f202e]"
                          >
                            ⚙ Trang quản trị Admin →
                          </Link>
                        )}

                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full rounded px-4 py-3 text-left font-semibold text-[#792f3b] transition hover:bg-[#e9e1d5]"
                        >
                          Đăng xuất
                        </button>

                      </div>
                    </>
                  ) : (
                    <div className="space-y-4 p-5">

                      <p className="text-sm font-bold">
                        Chào mừng đến Football Vintage
                      </p>

                      <p className="text-xs leading-6 text-[#68635c]">
                        Đăng nhập để mua sắm và theo dõi
                        các đơn hàng của bạn.
                      </p>

                      <Link
                        to="/login"
                        onClick={closeMenu}
                        className="block bg-[#792f3b] px-4 py-3 text-center text-sm font-bold text-white hover:bg-[#5f202e]"
                      >
                        Đăng nhập
                      </Link>

                      <Link
                        to="/register"
                        onClick={closeMenu}
                        className="block border border-[#792f3b] px-4 py-3 text-center text-sm font-bold text-[#792f3b] hover:bg-[#e9e1d5]"
                      >
                        Đăng ký tài khoản
                      </Link>
                    </div>
                  )}

                </div>
              </div>
            )}
          </div>

          {/* GIỎ HÀNG */}
          <Link
            to="/cart"
            className="flex h-10 w-10 items-center justify-center transition hover:text-[#792f3b]"
            aria-label="Giỏ hàng"
            title="Giỏ hàng"
          >
            <svg
              width="25"
              height="25"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
            </svg>
          </Link>

        </div>
      </div>

      {/* MENU DANH MỤC TRÊN ĐIỆN THOẠI */}
      <nav
        className="flex gap-5 overflow-x-auto border-t border-[#d9d0c0] px-5 py-3 lg:hidden"
        aria-label="Danh mục trên điện thoại"
      >
        {navItems.map((item) => {
          const active = isNavActive(item);

          return (
            <Link
              key={item.name}
              to={item.path}
              aria-current={active ? "page" : undefined}
              className={`shrink-0 whitespace-nowrap text-[11px] font-bold tracking-[0.05em] ${
                active
                  ? "text-[#792f3b]"
                  : "text-[#68635c]"
              }`}
            >
              {item.name}
            </Link>
          );
        })}
      </nav>

    </header>
  );
}

export default Header;
