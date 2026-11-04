import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import { createAdminProduct } from "../../services/adminProductService";
import ProductImageFields, { checkImages, uploadProductImage, addExtraImage, deleteExtraImage } from "./ProductImageFields";


const INITIAL_FORM = {
  productName: "",
  sku: "",
  categoryId: "",
  description: "",
  price: "",
  imageUrl: "",
};

const fieldClass =
  "w-full rounded-none border border-[#d9d0c0] bg-[#fffdf9] px-4 py-3 text-sm text-[#1c1b19] outline-none transition placeholder:text-[#a19a90] focus:border-[#792f3b] disabled:opacity-60";
const labelClass = "mb-2 block text-sm font-semibold text-[#302c29]";

function formatPrice(value) {
  if (value === "" || value == null || !Number.isFinite(Number(value))) {
    return "Chưa có giá";
  }
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(value));
}

function ImagePreview({ imageUrl, productName }) {
  const [failedUrl, setFailedUrl] = useState("");
  const url = imageUrl.trim();
  const showImage = Boolean(url) && failedUrl !== url;

  return (
    <div className="flex aspect-[4/5] items-center justify-center overflow-hidden border border-[#e4ded4] bg-[#ebe5da]">
      {showImage ? (
        <img
          src={url}
          alt={productName.trim() || "Ảnh xem trước sản phẩm"}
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
            {url ? "Không thể tải ảnh này" : "Ảnh sản phẩm sẽ hiển thị ở đây"}
          </p>
        </div>
      )}
    </div>
  );
}

export default function AdminAddProduct() {
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL_FORM);
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categoryError, setCategoryError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [coverFile, setCoverFile] = useState(null);
  const [extraFiles, setExtraFiles] = useState([]);
  const [imageValidationError, setImageValidationError] = useState("");
  const [saveStep, setSaveStep] = useState("");


  useEffect(() => {
    let active = true;
    async function loadCategories() {
      try {
        setLoadingCategories(true);
        setCategoryError("");
        const response = await api.get("/api/categories");
        if (!Array.isArray(response.data))
          throw new Error("Danh mục không hợp lệ");
        if (active) setCategories(response.data);
      } catch (err) {
        console.error("Lỗi tải danh mục:", err);
        if (active)
          setCategoryError(
            "Không thể tải danh mục. Vui lòng kiểm tra Backend.",
          );
      } finally {
        if (active) setLoadingCategories(false);
      }
    }
    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setError("");

    const productName = form.productName.trim();
    const sku = form.sku.trim();
    const description = form.description.trim();
    const imageUrl = form.imageUrl.trim();
    const categoryId = Number(form.categoryId);
    const price = Number(form.price);

    if (!productName || !sku || !form.categoryId || !form.price) {
      setError("Vui lòng nhập đầy đủ các trường bắt buộc.");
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

    const imageProblem = checkImages([
      ...(coverFile ? [coverFile] : []),
      ...extraFiles,
    ]);
    setImageValidationError(imageProblem);
    if (imageProblem) return;

    let productSaved = false;
    try {
      setSaving(true);
      setSaveStep("Đang xử lý ảnh và thông tin sản phẩm...");
      let uploadedCoverUrl = imageUrl;
      if (coverFile) {
        setSaveStep("Đang upload ảnh đại diện...");
        uploadedCoverUrl = await uploadProductImage(coverFile);
      }
      setSaveStep("Đang tạo sản phẩm...");
      const created = await createAdminProduct({
        productName,
        sku,
        categoryId,
        description,
        price,
        imageUrl: uploadedCoverUrl,
      });
      productSaved = true;
      // API POST /api/products trả về Product theo ProductController.java.
      const productId = created?.productId ?? created?.data?.productId;
      if (extraFiles.length && !productId) {
        setError("Sản phẩm đã được tạo nhưng API không trả về productId. Vui lòng kiểm tra danh sách sản phẩm trước khi thử lại; ảnh phụ chưa được liên kết.");
        return;
      }
      for (let index = 0; index < extraFiles.length; index++) {
        setSaveStep(`Đang upload ảnh phụ ${index + 1}/${extraFiles.length}...`);
        const uploadedUrl = await uploadProductImage(extraFiles[index]);
        await addExtraImage(productId, uploadedUrl, index + 1);
      }
      navigate("/admin/products", { replace: true });
    } catch (err) {
      console.error("Lỗi thêm sản phẩm:", err);
      const status = err.response?.status;
      if (productSaved) {
        setError("Sản phẩm đã được tạo nhưng một số ảnh phụ chưa lưu xong. Vui lòng vào Sửa sản phẩm để bổ sung ảnh, không bấm Thêm lần nữa.");
      } else if (status === 400)
        setError("Dữ liệu sản phẩm không hợp lệ. Vui lòng kiểm tra lại.");
      else if (status === 409)
        setError("SKU đã tồn tại hoặc sản phẩm bị trùng.");
      else if (status === 401 || status === 403)
        setError("Tài khoản không có quyền thêm sản phẩm.");
      else
        setError(
          "Chưa xác định được kết quả thêm sản phẩm. Hãy kiểm tra danh sách trước khi thử lại.",
        );
    } finally {
      setSaving(false);
      setSaveStep("");
    }
  };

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
          Thêm sản phẩm mới
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#68635c]">
          Tạo sản phẩm thời trang Jackets hoặc Tees & Polos cho cửa hàng.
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
              Các trường có dấu * là bắt buộc.
            </p>
          </div>
          <form
            id="add-product-form"
            onSubmit={handleSubmit}
            className="space-y-6"
          >
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="productName">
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
                  placeholder="Vintage Track Jacket Burgundy"
                  className={fieldClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="sku">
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
                  placeholder="FV-JACKET-BURGUNDY"
                  className={fieldClass}
                />
              </div>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="categoryId">
                  Danh mục *
                </label>
                <select
                  id="categoryId"
                  name="categoryId"
                  required
                  disabled={loadingCategories || Boolean(categoryError)}
                  value={form.categoryId}
                  onChange={handleChange}
                  className={fieldClass}
                >
                  <option value="">
                    {loadingCategories
                      ? "Đang tải danh mục..."
                      : "Chọn danh mục"}
                  </option>
                  {categories.map((category) => (
                    <option
                      key={category.categoryId}
                      value={category.categoryId}
                    >
                      {category.categoryName}
                    </option>
                  ))}
                </select>
                {categoryError && (
                  <p role="alert" className="mt-2 text-sm text-[#792f3b]">
                    {categoryError}
                  </p>
                )}
              </div>
              <div>
                <label className={labelClass} htmlFor="price">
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
                  placeholder="890000"
                  className={fieldClass}
                />
                <p className="mt-2 text-xs text-[#68635c]">
                  Ví dụ: 890000 tương đương 890.000đ.
                </p>
              </div>
            </div>
            <div>
              <label className={labelClass} htmlFor="description">
                Mô tả sản phẩm
              </label>
              <textarea
                id="description"
                name="description"
                rows={5}
                maxLength={2000}
                value={form.description}
                onChange={handleChange}
                placeholder="Chất liệu, phom dáng, cảm hứng thiết kế..."
                className={`${fieldClass} resize-y`}
              />
            </div>
            <ProductImageFields
              coverFile={coverFile}
              onCoverFileChange={setCoverFile}
              extraFiles={extraFiles}
              onExtraFilesChange={setExtraFiles}
              disabled={saving}
              validationError={imageValidationError}
            />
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
              Lưu sản phẩm
            </h2>
            <p className="mb-5 text-sm leading-7 text-[#68635c]">
              Sau khi tạo sản phẩm, vào Quản lý size để thêm S, M, L, XL và số
              lượng tồn kho.
            </p>
            <button
              type="submit"
              form="add-product-form"
              disabled={
                saving ||
                loadingCategories ||
                Boolean(categoryError) ||
                categories.length === 0
              }
              className="w-full bg-[#792f3b] px-5 py-4 text-sm font-bold text-white transition hover:bg-[#5c202b] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (saveStep || "Đang lưu sản phẩm...") : "Thêm sản phẩm →"}
            </button>
            <Link
              to="/admin/products"
              className="mt-3 block border border-[#d9d0c0] px-5 py-3 text-center text-sm font-semibold text-[#68635c] hover:border-[#792f3b]"
            >
              Hủy và quay lại
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
