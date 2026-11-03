import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../services/api";
import {
  getAdminProductById,
  updateAdminProduct,
} from "../../services/adminProductService";

const EMPTY_FORM = {
  productName: "",
  sku: "",
  categoryId: "",
  description: "",
  price: "",
  imageUrl: "",
};
const fieldClass =
  "w-full border border-[#d9d0c0] bg-[#fffdf9] px-4 py-3 text-sm text-[#1c1b19] outline-none focus:border-[#792f3b] placeholder:text-[#a19a90] disabled:opacity-60";
const labelClass = "mb-2 block text-sm font-semibold text-[#302c29]";

function formatPrice(value) {
  if (value === "" || value == null || !Number.isFinite(Number(value)))
    return "Chưa có giá";
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(value));
}

function ImagePreview({ imageUrl, productName }) {
  const [failedUrl, setFailedUrl] = useState("");
  const url = imageUrl.trim();
  return (
    <div className="flex aspect-[4/5] items-center justify-center overflow-hidden border border-[#e4ded4] bg-[#ebe5da]">
      {url && failedUrl !== url ? (
        <img
          src={url}
          alt={productName.trim() || "Ảnh sản phẩm"}
          onError={() => setFailedUrl(url)}
          className="h-full w-full object-contain"
        />
      ) : (
        <div className="px-5 text-center text-[#857d73]">
          <svg
            className="mx-auto mb-3 h-12 w-12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            aria-hidden="true"
          >
            <rect x="3" y="4" width="18" height="16" rx="1" />
            <circle cx="8" cy="9" r="2" />
            <path d="m3 17 6-5 4 3 3-2 5 5" />
          </svg>
          <p className="text-sm">
            {url ? "Không thể tải ảnh này" : "Chưa có ảnh sản phẩm"}
          </p>
        </div>
      )}
    </div>
  );
}

export default function AdminEditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        setLoading(true);
        setError("");
        const [product, categoryResponse] = await Promise.all([
          getAdminProductById(id),
          api.get("/api/categories"),
        ]);
        const categoryList = categoryResponse.data;
        if (!product || !Array.isArray(categoryList))
          throw new Error("Dữ liệu sản phẩm không hợp lệ");
        const matchingCategory = categoryList.find(
          (category) => category.categoryName === product.categoryName,
        );
        const resolvedCategoryId =
          product.categoryId ?? matchingCategory?.categoryId ?? "";
        if (!active) return;
        setCategories(categoryList);
        setForm({
          productName: product.productName ?? "",
          sku: product.sku ?? "",
          categoryId: String(resolvedCategoryId),
          description: product.description ?? "",
          price: String(product.price ?? ""),
          imageUrl: product.imageUrl ?? "",
        });
      } catch (err) {
        console.error("Lỗi tải sản phẩm:", err);
        if (active)
          setError(
            err.response?.status === 404
              ? "Không tìm thấy sản phẩm cần chỉnh sửa."
              : "Không thể tải thông tin sản phẩm.",
          );
      } finally {
        if (active) setLoading(false);
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, [id]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving || loading) return;
    setError("");
    const productName = form.productName.trim();
    const sku = form.sku.trim();
    const description = form.description.trim();
    const imageUrl = form.imageUrl.trim();
    const categoryId = Number(form.categoryId);
    const price = Number(form.price);

    if (!productName || !sku || !form.categoryId || !form.price) {
      setError("Vui lòng nhập đầy đủ thông tin bắt buộc.");
      return;
    }
    if (!Number.isSafeInteger(price) || price <= 0) {
      setError("Giá bán phải là số nguyên dương (VNĐ).");
      return;
    }
    if (
      !Number.isInteger(categoryId) ||
      categoryId <= 0 ||
      !categories.some((category) => Number(category.categoryId) === categoryId)
    ) {
      setError("Vui lòng chọn danh mục hợp lệ.");
      return;
    }

    try {
      setSaving(true);
      await updateAdminProduct(id, {
        productName,
        sku,
        categoryId,
        description,
        price,
        imageUrl,
      });
      navigate("/admin/products", { replace: true });
    } catch (err) {
      console.error("Lỗi cập nhật sản phẩm:", err);
      const status = err.response?.status;
      if (status === 400) setError("Dữ liệu cập nhật không hợp lệ.");
      else if (status === 409)
        setError("SKU đã tồn tại hoặc trùng với sản phẩm khác.");
      else if (status === 404) setError("Sản phẩm không còn tồn tại.");
      else if (status === 401 || status === 403)
        setError("Bạn không có quyền chỉnh sửa sản phẩm.");
      else
        setError(
          "Chưa xác định được kết quả cập nhật. Hãy kiểm tra sản phẩm trước khi thử lại.",
        );
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <div className="min-h-[60vh] bg-[#f7f4ed] py-20 text-center text-[#68635c]">
        Đang tải thông tin sản phẩm...
      </div>
    );

  return (
    <div
      className="min-h-screen space-y-7 bg-[#f7f4ed] text-[#1c1b19]"
      style={{ fontFamily: '"Segoe UI", Arial, sans-serif' }}
    >
      <header className="border-b border-[#d9d0c0] pb-7">
        <Link
          to="/admin/products"
          className="mb-5 inline-block text-sm font-semibold text-[#792f3b] hover:underline"
        >
          ← Quay lại quản lý sản phẩm
        </Link>
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[#792f3b]">
          FOOTBALL VINTAGE / PRODUCT MANAGEMENT
        </p>
        <h1 className="text-3xl font-bold tracking-normal md:text-4xl">
          Chỉnh sửa sản phẩm
        </h1>
        <p className="mt-3 text-sm text-[#68635c]">
          Cập nhật thông tin sản phẩm #{id} và xem trước thay đổi.
        </p>
      </header>
      {error && (
        <div
          role="alert"
          className="border-l-4 border-[#792f3b] bg-[#f1e4e3] px-5 py-4 text-sm text-[#792f3b]"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="border border-[#d9d0c0] bg-[#fffdf9] p-5 sm:p-8">
          <div className="mb-7 border-b border-[#e4ded4] pb-5">
            <h2 className="text-2xl font-bold tracking-normal">
              Thông tin sản phẩm
            </h2>
            <p className="mt-2 text-sm text-[#68635c]">
              Điều chỉnh thông tin; size và tồn kho được quản lý riêng.
            </p>
          </div>
          <form
            id="edit-product-form"
            onSubmit={handleSubmit}
            className="space-y-6"
          >
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label htmlFor="productName" className={labelClass}>
                  Tên sản phẩm *
                </label>
                <input
                  id="productName"
                  name="productName"
                  type="text"
                  required
                  maxLength={200}
                  value={form.productName}
                  onChange={handleChange}
                  className={fieldClass}
                />
              </div>
              <div>
                <label htmlFor="sku" className={labelClass}>
                  SKU *
                </label>
                <input
                  id="sku"
                  name="sku"
                  type="text"
                  required
                  maxLength={100}
                  value={form.sku}
                  onChange={handleChange}
                  className={fieldClass}
                />
              </div>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label htmlFor="categoryId" className={labelClass}>
                  Danh mục *
                </label>
                <select
                  id="categoryId"
                  name="categoryId"
                  required
                  value={form.categoryId}
                  onChange={handleChange}
                  className={fieldClass}
                >
                  <option value="">Chọn danh mục</option>
                  {categories.map((category) => (
                    <option
                      key={category.categoryId}
                      value={category.categoryId}
                    >
                      {category.categoryName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="price" className={labelClass}>
                  Giá bán (VNĐ) *
                </label>
                <input
                  id="price"
                  name="price"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={form.price}
                  onChange={handleChange}
                  className={fieldClass}
                />
                <p className="mt-2 text-xs text-[#68635c]">
                  Ví dụ: 890000 tương đương 890.000đ.
                </p>
              </div>
            </div>
            <div>
              <label htmlFor="description" className={labelClass}>
                Mô tả sản phẩm
              </label>
              <textarea
                id="description"
                name="description"
                rows={5}
                maxLength={2000}
                value={form.description}
                onChange={handleChange}
                className={`${fieldClass} resize-y`}
              />
            </div>
            <div>
              <label htmlFor="imageUrl" className={labelClass}>
                Đường dẫn ảnh sản phẩm
              </label>
              <input
                id="imageUrl"
                name="imageUrl"
                type="text"
                maxLength={1000}
                value={form.imageUrl}
                onChange={handleChange}
                placeholder="/images/vintage-jacket.jpg"
                className={fieldClass}
              />
              <p className="mt-2 text-xs leading-6 text-[#68635c]">
                Đường dẫn ảnh trong public/images hoặc URL ảnh hợp lệ.
              </p>
            </div>
          </form>
        </section>
        <aside className="space-y-6">
          <section className="border border-[#d9d0c0] bg-[#fffdf9] p-5">
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.1em] text-[#792f3b]">
              LIVE PREVIEW
            </p>
            <h2 className="mb-5 text-xl font-bold tracking-normal">
              Xem trước sản phẩm
            </h2>
            <ImagePreview
              imageUrl={form.imageUrl}
              productName={form.productName}
            />
            <p className="mt-5 break-words text-base font-bold">
              {form.productName.trim() || "Tên sản phẩm"}
            </p>
            <p className="mt-2 text-lg font-bold text-[#792f3b]">
              {formatPrice(form.price)}
            </p>
            <p className="mt-2 text-xs text-[#68635c]">
              {categories.find(
                (category) => String(category.categoryId) === form.categoryId,
              )?.categoryName || "Chưa chọn danh mục"}
            </p>
          </section>
          <section className="border border-[#d9d0c0] bg-[#fffdf9] p-5">
            <h2 className="mb-3 text-xl font-bold tracking-normal">
              Lưu thay đổi
            </h2>
            <p className="mb-5 text-sm leading-7 text-[#68635c]">
              Thông tin sản phẩm được cập nhật qua Spring Boot. Tồn kho chỉ thay
              đổi trong trang quản lý size.
            </p>
            <button
              type="submit"
              form="edit-product-form"
              disabled={saving || categories.length === 0}
              className="w-full bg-[#792f3b] px-5 py-4 text-sm font-bold text-white transition hover:bg-[#5c202b] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Đang lưu..." : "Lưu thay đổi →"}
            </button>
            <Link
              to={`/admin/products/${id}/variants`}
              className="mt-3 block border border-[#792f3b] px-5 py-3 text-center text-sm font-bold text-[#792f3b] hover:bg-[#f7f4ed]"
            >
              Quản lý size & tồn kho
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
