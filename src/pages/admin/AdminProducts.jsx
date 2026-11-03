import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  getAdminProducts,
  deleteAdminProduct,
} from "../../services/adminProductService";

// Football Vintage – quản lý sản phẩm.
// Giữ nguyên API và đường dẫn CRUD hiện tại.
const formatPrice = (price) => {
  if (price === null || price === undefined || price === "") {
    return "Chưa có giá";
  }
  const value = Number(price);
  if (!Number.isFinite(value)) return "Chưa có giá";
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);
};

function ProductImage({ product }) {
  const [imageError, setImageError] = useState(false);
  const imageUrl = typeof product.imageUrl === "string" ? product.imageUrl.trim() : "";

  return (
    <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden border border-[#e1d8ca] bg-[#f1ede5]">
      {imageUrl && !imageError ? (
        <img
          src={imageUrl}
          alt={product.productName || "Ảnh sản phẩm"}
          loading="lazy"
          onError={() => setImageError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <svg width="36" height="36" viewBox="0 0 48 48" fill="none" stroke="#8b8174" strokeWidth="1.5" aria-label="Chưa có ảnh sản phẩm">
          <path d="m16 8 8 4 8-4 9 10-8 5-3-5v22H18V18l-3 5-8-5 9-10Z" />
          <path d="M19 10c.7 5 9.3 5 10 0" />
        </svg>
      )}
    </div>
  );
}

const cardClass = "border border-[#d9d0c0] bg-[#fffdf9]";
const controlClass = "min-w-0 border border-[#d9d0c0] bg-[#fffdf9] px-4 py-3 text-sm text-[#1c1b19] outline-none transition focus:border-[#792f3b] focus:ring-1 focus:ring-[#792f3b]";

function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [sort, setSort] = useState("default");

  const fetchProducts = useCallback(async () => {
    const data = await getAdminProducts();
    if (!Array.isArray(data)) {
      throw new Error("Dữ liệu sản phẩm không hợp lệ.");
    }
    setProducts(data);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      try {
        setLoading(true);
        setError("");
        const data = await getAdminProducts();
        if (!Array.isArray(data)) {
          throw new Error("Dữ liệu sản phẩm không hợp lệ.");
        }
        if (active) setProducts(data);
      } catch (err) {
        if (!active) return;
        console.error("Lỗi tải sản phẩm:", err);
        setError("Không thể tải danh sách sản phẩm. Vui lòng kiểm tra kết nối Backend.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProducts();
    return () => { active = false; };
  }, []);

  const handleRefresh = async () => {
    if (refreshing || loading || deletingId !== null) return;
    try {
      setRefreshing(true);
      setError("");
      setMessage("");
      await fetchProducts();
      setMessage("Danh sách sản phẩm đã được làm mới.");
    } catch (err) {
      console.error("Lỗi làm mới:", err);
      setError("Không thể làm mới danh sách sản phẩm.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    if (deletingId !== null || refreshing || loading) return;
    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn ngừng bán sản phẩm này?\n\n` +
      `Tên: ${product.productName}\nSKU: ${product.sku}\n\n` +
      `Sản phẩm sẽ bị ẩn khỏi danh sách bán hàng. ` +
      `Dữ liệu lịch sử đơn hàng sẽ được giữ lại.`
    );
    if (!confirmed) return;
    setError("");
    setMessage("");
    try {
      setDeletingId(product.productId);
      await deleteAdminProduct(product.productId);
      await fetchProducts();
      setMessage(`Đã ngừng bán sản phẩm "${product.productName}".`);
    } catch (err) {
      console.error("Lỗi xóa sản phẩm:", err);
      const status = err.response?.status;
      if (status === 401 || status === 403) {
        setError("Bạn không có quyền ngừng bán sản phẩm.");
      } else if (status === 404) {
        setError("Sản phẩm không tồn tại hoặc đã ngừng bán.");
      } else if (status === 409) {
        setError("Không thể ngừng bán sản phẩm do ràng buộc dữ liệu.");
      } else {
        setError("Chưa xác định được kết quả thao tác. Hãy làm mới danh sách và kiểm tra trước khi thử lại.");
      }
    } finally {
      setDeletingId(null);
    }
  };

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.categoryName).filter(Boolean))],
    [products]
  );

  const filteredProducts = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase("vi");
    return products
      .filter((product) => {
        const name = String(product.productName || "").toLocaleLowerCase("vi");
        const sku = String(product.sku || "").toLocaleLowerCase("vi");
        const matchesSearch = name.includes(keyword) || sku.includes(keyword);
        const matchesCategory = categoryFilter === "ALL" || product.categoryName === categoryFilter;
        return matchesSearch && matchesCategory;
      })
      .sort((a, b) => {
        if (sort === "price-asc") return Number(a.price) - Number(b.price);
        if (sort === "price-desc") return Number(b.price) - Number(a.price);
        if (sort === "name") return String(a.productName || "").localeCompare(String(b.productName || ""), "vi");
        return Number(b.productId) - Number(a.productId);
      });
  }, [products, search, categoryFilter, sort]);

  const busy = loading || refreshing || deletingId !== null;

  return (
    <div
      className="min-h-screen space-y-8 bg-[#f7f4ed] text-[#1c1b19]"
      style={{ fontFamily: '"Segoe UI", Arial, sans-serif' }}
    >
      {/* HEADER */}
      <section className="flex flex-col justify-between gap-5 border-b border-[#d9d0c0] pb-8 lg:flex-row lg:items-end">
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-[#792f3b]">
            FOOTBALL VINTAGE / PRODUCT MANAGEMENT
          </p>
          <h1 className="text-3xl font-bold tracking-normal text-[#1c1b19] sm:text-4xl">
            Quản lý sản phẩm
          </h1>
          <p className="mt-4 text-sm leading-7 text-[#68635c]">
            Quản lý Jackets, Tees & Polos, giá bán, hình ảnh và tồn kho của Football Vintage.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={busy}
            className="border border-[#792f3b] px-5 py-3 text-sm font-bold text-[#792f3b] transition hover:bg-[#792f3b] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {refreshing ? "Đang tải..." : "↻ Làm mới"}
          </button>
          <Link
            to="/admin/products/new"
            className="inline-flex items-center justify-center bg-[#792f3b] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#5f2430]"
          >
            + Thêm sản phẩm
          </Link>
        </div>
      </section>

      {/* THÔNG BÁO */}
      {error && (
        <div role="alert" className="border-l-4 border-[#792f3b] bg-[#f1e4e3] p-4 text-sm leading-6 text-[#792f3b]">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="border-l-4 border-[#465743] bg-[#e8ede4] p-4 text-sm leading-6 text-[#465743]">
          ✓ {message}
        </div>
      )}

      {/* THỐNG KÊ */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "Tổng sản phẩm đang bán", value: loading || (error && products.length === 0) ? "—" : products.length },
          { label: "Danh mục có sản phẩm", value: loading ? "—" : categories.length },
          { label: "Sản phẩm theo bộ lọc", value: loading ? "—" : filteredProducts.length },
        ].map((stat) => (
          <div key={stat.label} className={`${cardClass} p-6`}>
            <p className="text-sm font-medium text-[#68635c]">{stat.label}</p>
            <p className="mt-4 text-3xl font-bold text-[#792f3b]">{stat.value}</p>
          </div>
        ))}
      </section>

      {/* TÌM KIẾM, DANH MỤC, SẮP XẾP */}
      <section className={`${cardClass} p-5`}>
        <div className="mb-4 text-xs font-bold uppercase tracking-[0.12em] text-[#792f3b]">
          TÌM KIẾM & BỘ LỌC
        </div>
        <div className="flex flex-col gap-3 lg:flex-row">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm tên sản phẩm hoặc SKU..."
            aria-label="Tìm kiếm sản phẩm"
            className={`${controlClass} flex-1`}
          />
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Lọc danh mục"
            className={controlClass}
          >
            <option value="ALL">Tất cả danh mục</option>
            {categories.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            aria-label="Sắp xếp sản phẩm"
            className={controlClass}
          >
            <option value="default">Mới nhất theo ID</option>
            <option value="name">Tên A–Z</option>
            <option value="price-asc">Giá thấp đến cao</option>
            <option value="price-desc">Giá cao đến thấp</option>
          </select>
        </div>
      </section>

      {/* TRẠNG THÁI TẢI / TRỐNG */}
      {loading && (
        <div className={`${cardClass} px-6 py-14 text-center text-[#68635c]`}>
          Đang tải danh sách sản phẩm...
        </div>
      )}
      {!loading && error && products.length === 0 && (
        <div className={`${cardClass} px-6 py-12 text-center text-[#68635c]`}>
          Không thể hiển thị dữ liệu. Hãy kiểm tra Backend và bấm Làm mới.
        </div>
      )}
      {!loading && !error && filteredProducts.length === 0 && (
        <section className={`${cardClass} px-6 py-14 text-center`}>
          <h2 className="text-xl font-bold">Không tìm thấy sản phẩm</h2>
          <p className="mt-3 text-sm text-[#68635c]">Hãy thử thay đổi từ khóa hoặc danh mục.</p>
          <button
            type="button"
            onClick={() => { setSearch(""); setCategoryFilter("ALL"); setSort("default"); }}
            className="mt-6 text-sm font-bold text-[#792f3b] hover:underline"
          >
            Xóa bộ lọc
          </button>
        </section>
      )}

      {/* BẢNG SẢN PHẨM */}
      {!loading && filteredProducts.length > 0 && (
        <section className={`${cardClass} overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9d0c0] px-6 py-5">
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-[0.12em] text-[#792f3b]">PRODUCT COLLECTION</p>
              <h2 className="text-xl font-bold tracking-normal">Danh sách sản phẩm</h2>
            </div>
            <span className="text-sm text-[#68635c]">{filteredProducts.length} sản phẩm</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="bg-[#ebe5da] text-xs font-bold uppercase tracking-normal text-[#68635c]">
                <tr>
                  <th className="px-5 py-4">Sản phẩm</th>
                  <th className="px-5 py-4">SKU</th>
                  <th className="px-5 py-4">Danh mục</th>
                  <th className="px-5 py-4">Giá bán</th>
                  <th className="px-5 py-4">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => {
                  const isDeleting = deletingId === product.productId;
                  return (
                    <tr key={product.productId} className="border-t border-[#e5ded3] transition hover:bg-[#f7f4ed]">
                      <td className="px-5 py-5">
                        <div className="flex min-w-[250px] items-center gap-4">
                          <ProductImage key={`${product.productId}-${product.imageUrl}`} product={product} />
                          <div>
                            <p className="font-bold leading-6 text-[#1c1b19]">{product.productName}</p>
                            <p className="mt-1 text-xs text-[#857d73]">ID: {product.productId}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-5 text-[#68635c]">{product.sku || "—"}</td>
                      <td className="px-5 py-5 text-[#68635c]">{product.categoryName || "—"}</td>
                      <td className="whitespace-nowrap px-5 py-5 font-bold text-[#792f3b]">{formatPrice(product.price)}</td>
                      <td className="px-5 py-5">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 font-semibold">
                          <Link to={`/products/${product.productId}`} className="whitespace-nowrap text-[#1c1b19] hover:text-[#792f3b]">Xem</Link>
                          <Link to={`/admin/products/${product.productId}/edit`} className="whitespace-nowrap text-[#792f3b] hover:underline">Sửa</Link>
                          <Link to={`/admin/products/${product.productId}/variants`} className="whitespace-nowrap text-[#465743] hover:underline">Quản lý size</Link>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(product)}
                            disabled={busy}
                            className="whitespace-nowrap text-[#9b3343] hover:underline disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {isDeleting ? "Đang xử lý..." : "Ngừng bán"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* CHÚ GIẢI */}
      <section className={`${cardClass} px-6 py-5`}>
        <p className="text-sm leading-7 text-[#68635c]">
          <strong className="text-[#792f3b]">Lưu ý:</strong> “Ngừng bán” sử dụng API xóa mềm hiện có. Sản phẩm sẽ không còn trong danh sách bán công khai, nhưng dữ liệu lịch sử đơn hàng vẫn được giữ theo nghiệp vụ Backend. Quản lý số lượng của từng size tại mục “Quản lý size”.
        </p>
      </section>
    </div>
  );
}

export default AdminProducts;
