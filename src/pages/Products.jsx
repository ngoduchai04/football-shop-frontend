import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import ProductCard from "../components/ProductCard";
import { getAllProducts } from "../services/productService";

// ======================================
// FOOTBALL VINTAGE - DANH MỤC
// ======================================

const CATEGORIES = [
  {
    id: "all",
    label: "SHOP ALL",
    categoryName: "",
  },
  {
    id: "1",
    label: "JACKETS",
    categoryName: "Áo khoác thời trang",
  },
  {
    id: "2",
    label: "TEES & POLOS",
    categoryName: "Áo phông & Polo thể thao",
  },
];

const SORT_OPTIONS = [
  { value: "default", label: "Mặc định" },
  { value: "newest", label: "Sản phẩm mới nhất" },
  { value: "price-asc", label: "Giá thấp đến cao" },
  { value: "price-desc", label: "Giá cao đến thấp" },
  { value: "name-asc", label: "Tên A - Z" },
];

// ======================================
// HÀM TIỆN ÍCH
// ======================================

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function getCategory(value) {
  if (value === "1" || value === "2") {
    return value;
  }

  return "all";
}

function getSort(value) {
  return SORT_OPTIONS.some((option) => option.value === value)
    ? value
    : "default";
}

// API hiện tại trả categoryName.
// Chúng ta ánh xạ tên danh mục với ID mới.
function matchesCategory(product, categoryId) {
  if (categoryId === "all") {
    return true;
  }

  // Nếu sau này Backend trả CategoryId,
  // ưu tiên dùng ID để lọc chính xác.
  if (product.categoryId !== null && product.categoryId !== undefined) {
    return String(product.categoryId) === categoryId;
  }

  const expected = CATEGORIES.find((item) => item.id === categoryId);

  if (!expected) return false;

  return (
    normalizeText(product.categoryName) === normalizeText(expected.categoryName)
  );
}

// ======================================
// PRODUCTS PAGE
// ======================================

function Products() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Lấy trạng thái lọc trực tiếp từ URL.
  const category = getCategory(searchParams.get("category"));

  const sort = getSort(searchParams.get("sort"));

  const search = searchParams.get("q") || "";

  // ======================================
  // 1. LẤY SẢN PHẨM TỪ SPRING BOOT
  // ======================================

  useEffect(() => {
    let active = true;

    async function fetchProducts() {
      try {
        setLoading(true);
        setError("");

        const data = await getAllProducts();

        if (!Array.isArray(data)) {
          throw new Error("Dữ liệu trả về từ API không hợp lệ.");
        }

        if (active) {
          setProducts(data);
        }
      } catch (err) {
        console.error("Không thể tải sản phẩm:", err);

        if (active) {
          setError("Không thể tải danh sách sản phẩm từ Backend.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchProducts();

    return () => {
      active = false;
    };
  }, []);

  // ======================================
  // 2. CẬP NHẬT BỘ LỌC TRÊN URL
  // ======================================

  const updateParams = (changes) => {
    const next = new URLSearchParams(searchParams);

    Object.entries(changes).forEach(([key, value]) => {
      if (
        value === "" ||
        value === null ||
        value === undefined ||
        value === "all" ||
        value === "default"
      ) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    });

    setSearchParams(next, {
      replace: true,
    });
  };

  const handleCategoryChange = (value) => {
    updateParams({
      category: value,
    });
  };

  const handleSearchChange = (value) => {
    updateParams({
      q: value,
    });
  };

  const handleSortChange = (value) => {
    updateParams({
      sort: value,
    });
  };

  const resetFilters = () => {
    setSearchParams(
      {},
      {
        replace: true,
      },
    );
  };

  // ======================================
  // 3. TÌM KIẾM - LỌC - SẮP XẾP
  // ======================================

  const filteredProducts = useMemo(() => {
    const keyword = normalizeText(search);

    const result = products.filter((product) => {
      const productName = normalizeText(product.productName);

      const productSku = normalizeText(product.sku);

      const matchesSearch =
        !keyword ||
        productName.includes(keyword) ||
        productSku.includes(keyword);

      return matchesSearch && matchesCategory(product, category);
    });

    // Tạo bản sao đã lọc trước khi sắp xếp.
    return result.sort((a, b) => {
      if (sort === "price-asc") {
        return Number(a.price) - Number(b.price);
      }

      if (sort === "price-desc") {
        return Number(b.price) - Number(a.price);
      }

      if (sort === "name-asc") {
        return String(a.productName || "").localeCompare(
          String(b.productName || ""),
          "vi",
        );
      }

      if (sort === "newest") {
        // Khi API không có CreatedAt,
        // dùng ProductId giảm dần làm
        // thứ tự thêm sản phẩm gần đúng.
        return Number(b.productId) - Number(a.productId);
      }

      return 0;
    });
  }, [products, search, category, sort]);

  const selectedCategory = CATEGORIES.find((item) => item.id === category);

  // ======================================
  // 4. GIAO DIỆN
  // ======================================

  return (
    <div className="min-h-screen bg-[#f7f4ed] text-[#1c1b19]">
      {/* ================================= */}
      {/* PAGE HEADING */}
      {/* ================================= */}

      <section className="border-b border-[#d9d0c0]">
        <div className="mx-auto max-w-[1440px] px-6 py-14 lg:px-12 lg:py-20">
          <p className="mb-5 text-[11px] font-black uppercase tracking-[0.3em] text-[#792f3b]">
            FOOTBALL VINTAGE / THE COLLECTION
          </p>

          <h1 className="font-serif text-5xl font-bold leading-tight tracking-tight text-[#1c1b19] md:text-7xl">
            Everyday
            <br />
            <span className="italic text-[#792f3b]">Sportswear.</span>
          </h1>

          <p className="mt-7 max-w-[620px] text-sm leading-8 text-[#68635c]">
            Khám phá những thiết kế áo khoác, áo phông và polo mang tinh thần
            thể thao cổ điển. Phong cách vintage kết hợp cùng thời trang đường
            phố hiện đại.
          </p>

          <div className="mt-8 flex items-center gap-2 text-xs text-[#857d73]">
            <Link to="/" className="transition hover:text-[#792f3b]">
              Trang chủ
            </Link>

            <span>/</span>

            <span className="font-bold text-[#792f3b]">Shop All</span>
          </div>
        </div>
      </section>

      {/* ================================= */}
      {/* HERITAGE COLLECTION STRIP */}
      {/* ================================= */}

      <div className="border-b border-[#d9d0c0] bg-[#ebe5da]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-6 py-4 lg:px-12">
          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#465743]">
            Heritage Sportswear
          </p>

          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#792f3b]">
            Matchday / Everyday
          </p>
        </div>
      </div>

      {/* ================================= */}
      {/* PRODUCTS COLLECTION */}
      {/* ================================= */}

      <section className="mx-auto max-w-[1440px] px-6 py-12 lg:px-12">
        <div className="mb-8 flex flex-col justify-between gap-7 border-b border-[#d9d0c0] pb-7 xl:flex-row xl:items-end">
          {/* DANH MỤC */}
          <div>
            <p className="mb-5 text-[10px] font-black uppercase tracking-[0.2em] text-[#857d73]">
              Browse by collection
            </p>

            <div
              className="flex flex-wrap items-center gap-5 sm:gap-8"
              role="group"
              aria-label="Lọc theo danh mục"
            >
              {CATEGORIES.map((item) => {
                const active = category === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleCategoryChange(item.id)}
                    aria-pressed={active}
                    className={`border-b-2 pb-3 text-xs font-black uppercase tracking-[0.06em] transition ${
                      active
                        ? "border-[#792f3b] text-[#792f3b]"
                        : "border-transparent text-[#68635c] hover:border-[#d9d0c0] hover:text-[#1c1b19]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* TÌM KIẾM VÀ SẮP XẾP */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#857d73]"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>

              <input
                type="search"
                value={search}
                onChange={(event) => handleSearchChange(event.target.value)}
                placeholder="Tìm áo khoác, polo..."
                aria-label="Tìm kiếm sản phẩm"
                className="w-full border border-[#d9d0c0] bg-[#fffdf9] py-3 pl-11 pr-4 text-sm text-[#1c1b19] outline-none transition placeholder:text-[#a19a90] focus:border-[#792f3b] sm:w-64"
              />
            </div>

            <select
              value={sort}
              onChange={(event) => handleSortChange(event.target.value)}
              aria-label="Sắp xếp sản phẩm"
              className="border border-[#d9d0c0] bg-[#fffdf9] px-4 py-3 text-sm text-[#1c1b19] outline-none transition focus:border-[#792f3b]"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* ================================= */}
        {/* THÔNG TIN BỘ SƯU TẬP */}
        {/* ================================= */}

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#792f3b]">
              Selected Collection
            </p>

            <h2 className="mt-2 font-serif text-3xl font-bold text-[#1c1b19]">
              {selectedCategory?.label || "SHOP ALL"}
            </h2>
          </div>

          {!loading && !error && (
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#68635c]">
              {filteredProducts.length} sản phẩm
            </p>
          )}
        </div>

        {/* ================================= */}
        {/* TRẠNG THÁI TẢI DỮ LIỆU */}
        {/* ================================= */}

        {loading && (
          <div className="border border-[#d9d0c0] bg-[#fffdf9] px-6 py-20 text-center">
            <p className="font-serif text-2xl italic text-[#792f3b]">
              Đang tải bộ sưu tập...
            </p>
          </div>
        )}

        {/* ================================= */}
        {/* THÔNG BÁO LỖI */}
        {/* ================================= */}

        {!loading && error && (
          <div
            role="alert"
            className="border border-[#792f3b]/30 bg-[#792f3b]/5 p-8 text-center text-[#792f3b]"
          >
            <p className="font-bold">{error}</p>
          </div>
        )}

        {/* ================================= */}
        {/* KHÔNG CÓ SẢN PHẨM */}
        {/* ================================= */}

        {!loading && !error && filteredProducts.length === 0 && (
          <div className="border border-[#d9d0c0] bg-[#fffdf9] px-6 py-20 text-center">
            <p className="mb-4 text-[10px] font-bold uppercase tracking-[0.3em] text-[#792f3b]">
              FOOTBALL VINTAGE
            </p>

            <h3 className="font-serif text-3xl font-bold italic text-[#1c1b19]">
              Collection coming soon.
            </h3>

            <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-[#68635c]">
              Hiện chưa có sản phẩm phù hợp với lựa chọn của bạn. Những thiết kế
              vintage sportswear mới sẽ sớm được cập nhật.
            </p>

            {(category !== "all" || search.trim() || sort !== "default") && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-8 inline-flex items-center justify-center border border-[#792f3b] px-7 py-3 text-xs font-black uppercase tracking-wider text-[#792f3b] transition hover:bg-[#792f3b] hover:text-white"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
        )}

        {/* ================================= */}
        {/* DANH SÁCH SẢN PHẨM */}
        {/* ================================= */}

        {!loading && !error && filteredProducts.length > 0 && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {filteredProducts.map((product) => (
              <ProductCard key={product.productId} product={product} />
            ))}
          </div>
        )}

        {/* ================================= */}
        {/* FOOTER CỦA COLLECTION */}
        {/* ================================= */}

        <div className="mt-16 border-t border-[#d9d0c0] pt-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <p className="font-serif text-lg italic text-[#792f3b]">
              Beyond the pitch. Beyond the game.
            </p>

            <Link
              to="/"
              className="text-xs font-black uppercase tracking-[0.1em] text-[#1c1b19] transition hover:text-[#792f3b]"
            >
              ← Về trang chủ
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Products;
