import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getAdminProductById } from "../../services/adminProductService";
import {
  getAdminVariants,
  createAdminVariant,
  updateAdminVariantStock,
  deleteAdminVariant,
} from "../../services/adminVariantService";

const SIZES = ["S", "M", "L", "XL", "XXL"];
const fieldClass =
  "w-full border border-[#d9d0c0] bg-[#fffdf9] px-4 py-3 text-sm text-[#1c1b19] outline-none focus:border-[#792f3b] disabled:opacity-60";

function StockBadge({ count }) {
  const value = Number(count ?? 0);
  const soldOut = value === 0;
  const low = value > 0 && value <= 5;
  return (
    <span
      className={`inline-block border px-3 py-1 text-xs font-semibold ${
        soldOut
          ? "border-[#c7a5aa] bg-[#f1e4e3] text-[#792f3b]"
          : low
            ? "border-[#c5a36c] bg-[#f5eddd] text-[#84602e]"
            : "border-[#a6b7a0] bg-[#e8ede4] text-[#465743]"
      }`}
    >
      {soldOut ? "Hết hàng" : low ? "Sắp hết" : "Còn hàng"}
    </span>
  );
}

export default function AdminVariants() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [variants, setVariants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({ size: "S", sku: "", stockQuantity: "0" });
  const [stockInputs, setStockInputs] = useState({});

  const loadData = useCallback(async () => {
    const [productData, variantData] = await Promise.all([
      getAdminProductById(id),
      getAdminVariants(id),
    ]);
    if (!productData || !Array.isArray(variantData)) {
      throw new Error("Dữ liệu sản phẩm hoặc size không hợp lệ.");
    }
    setProduct(productData);
    setVariants(variantData);
    const nextStockInputs = {};
    variantData.forEach((variant) => {
      nextStockInputs[variant.variantId] = String(variant.stockQuantity ?? 0);
    });
    setStockInputs(nextStockInputs);
  }, [id]);

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      try {
        setLoading(true);
        setError("");
        const [productData, variantData] = await Promise.all([
          getAdminProductById(id),
          getAdminVariants(id),
        ]);
        if (!active) return;
        if (!productData || !Array.isArray(variantData))
          throw new Error("Dữ liệu không hợp lệ.");
        setProduct(productData);
        setVariants(variantData);
        const nextStockInputs = {};
        variantData.forEach((variant) => {
          nextStockInputs[variant.variantId] = String(
            variant.stockQuantity ?? 0,
          );
        });
        setStockInputs(nextStockInputs);
      } catch (err) {
        if (!active) return;
        console.error("Lỗi tải biến thể:", err);
        setError(
          err.response?.status === 404
            ? "Không tìm thấy sản phẩm."
            : "Không thể tải sản phẩm và danh sách size.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    initialLoad();
    return () => {
      active = false;
    };
  }, [id]);

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setError("");
    setMessage("");
  };

  const handleCreateVariant = async (event) => {
    event.preventDefault();
    if (processing) return;
    setError("");
    setMessage("");
    const size = form.size.trim().toUpperCase();
    const sku = form.sku.trim();
    const stockQuantity = Number(form.stockQuantity);
    if (!size || !sku || form.stockQuantity === "") {
      setError("Vui lòng nhập đủ thông tin kích cỡ.");
      return;
    }
    if (!Number.isSafeInteger(stockQuantity) || stockQuantity < 0) {
      setError("Tồn kho phải là số nguyên không âm.");
      return;
    }
    if (
      variants.some((variant) => String(variant.size).toUpperCase() === size)
    ) {
      setError(`Size ${size} đã tồn tại trong sản phẩm.`);
      return;
    }
    try {
      setProcessing(true);
      await createAdminVariant(id, { size, sku, stockQuantity });
      await loadData();
      setForm({ size: "S", sku: "", stockQuantity: "0" });
      setMessage(`Đã thêm size ${size} thành công.`);
    } catch (err) {
      console.error("Lỗi thêm size:", err);
      const status = err.response?.status;
      if (status === 409) setError("Size hoặc SKU đã tồn tại.");
      else if (status === 400) setError("Thông tin size không hợp lệ.");
      else if (status === 401 || status === 403)
        setError("Bạn không có quyền thêm biến thể.");
      else
        setError(
          "Chưa rõ kết quả thêm size. Hãy tải lại và kiểm tra trước khi thử lại.",
        );
    } finally {
      setProcessing(false);
    }
  };

  const handleUpdateStock = async (variant) => {
    if (processing) return;
    setError("");
    setMessage("");
    const rawValue = stockInputs[variant.variantId];
    const stockQuantity = Number(rawValue);
    if (
      rawValue === "" ||
      rawValue === undefined ||
      !Number.isSafeInteger(stockQuantity) ||
      stockQuantity < 0
    ) {
      setError("Tồn kho phải là số nguyên không âm.");
      return;
    }
    if (stockQuantity === Number(variant.stockQuantity)) {
      setMessage("Tồn kho không có thay đổi.");
      return;
    }
    try {
      setProcessing(true);
      await updateAdminVariantStock(variant.variantId, stockQuantity);
      await loadData();
      setMessage(`Đã cập nhật tồn kho size ${variant.size}.`);
    } catch (err) {
      console.error("Lỗi cập nhật tồn kho:", err);
      const status = err.response?.status;
      if (status === 400) setError("Số lượng tồn kho không hợp lệ.");
      else if (status === 404) setError("Không tìm thấy biến thể.");
      else if (status === 401 || status === 403)
        setError("Bạn không có quyền cập nhật tồn kho.");
      else
        setError(
          "Chưa rõ kết quả cập nhật. Hãy tải lại và kiểm tra trước khi thử lại.",
        );
    } finally {
      setProcessing(false);
    }
  };

  const handleDeleteVariant = async (variant) => {
    if (processing) return;
    const confirmed = window.confirm(
      `Bạn chắc chắn muốn xóa size ${variant.size} (${variant.sku})?\n\nLưu ý: thao tác này có thể ảnh hưởng dữ liệu giỏ hàng hoặc đơn hàng đang tham chiếu biến thể.`,
    );
    if (!confirmed) return;
    setError("");
    setMessage("");
    try {
      setProcessing(true);
      await deleteAdminVariant(id, variant.variantId);
      await loadData();
      setMessage(`Đã xóa size ${variant.size}.`);
    } catch (err) {
      console.error("Lỗi xóa biến thể:", err);
      const status = err.response?.status;
      if (status === 409)
        setError("Không thể xóa size vì còn ràng buộc dữ liệu.");
      else if (status === 401 || status === 403)
        setError("Bạn không có quyền xóa biến thể.");
      else
        setError(
          "Chưa rõ kết quả xóa. Hãy tải lại và kiểm tra trước khi thử lại.",
        );
    } finally {
      setProcessing(false);
    }
  };

  const totalStock = variants.reduce(
    (sum, variant) => sum + Number(variant.stockQuantity ?? 0),
    0,
  );
  const lowStockCount = variants.filter(
    (variant) => Number(variant.stockQuantity ?? 0) <= 5,
  ).length;

  if (loading)
    return (
      <div className="min-h-[60vh] bg-[#f7f4ed] py-20 text-center text-[#68635c]">
        Đang tải kích cỡ và tồn kho...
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
          FOOTBALL VINTAGE / INVENTORY MANAGEMENT
        </p>
        <h1 className="text-3xl font-bold tracking-normal md:text-4xl">
          Quản lý size & tồn kho
        </h1>
        <p className="mt-3 text-sm text-[#68635c]">
          {product
            ? `${product.productName} — SKU: ${product.sku}`
            : `Sản phẩm #${id}`}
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
      {message && (
        <div
          role="status"
          className="border-l-4 border-[#465743] bg-[#e8ede4] px-5 py-4 text-sm text-[#465743]"
        >
          {message}
        </div>
      )}

      {product && (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              { label: "Sản phẩm", value: product.productName },
              { label: "Số size hiện có", value: variants.length },
              { label: "Tổng tồn kho", value: totalStock },
            ].map((item) => (
              <div
                key={item.label}
                className="border border-[#d9d0c0] bg-[#fffdf9] p-6"
              >
                <p className="mb-3 text-sm text-[#68635c]">{item.label}</p>
                <p className="break-words text-2xl font-bold text-[#792f3b]">
                  {item.value}
                </p>
              </div>
            ))}
          </section>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            <section className="overflow-hidden border border-[#d9d0c0] bg-[#fffdf9]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9d0c0] p-5 sm:p-6">
                <h2 className="text-xl font-bold tracking-normal">
                  Danh sách kích cỡ
                </h2>
                <span className="text-xs font-semibold text-[#68635c]">
                  {lowStockCount} size hết / sắp hết hàng
                </span>
              </div>
              {variants.length === 0 ? (
                <div className="px-6 py-16 text-center text-sm text-[#68635c]">
                  Sản phẩm chưa có kích cỡ. Hãy thêm size ở biểu mẫu bên cạnh.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead className="bg-[#ebe5da] text-xs font-bold uppercase tracking-normal text-[#68635c]">
                      <tr>
                        <th className="px-5 py-4">Size</th>
                        <th className="px-5 py-4">SKU biến thể</th>
                        <th className="px-5 py-4">Trạng thái</th>
                        <th className="px-5 py-4">Tồn kho</th>
                        <th className="px-5 py-4">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {variants.map((variant) => (
                        <tr
                          key={variant.variantId}
                          className="border-t border-[#e4ded4] hover:bg-[#f7f4ed]"
                        >
                          <td className="px-5 py-5">
                            <span className="inline-flex h-10 min-w-10 items-center justify-center border border-[#d9d0c0] px-2 font-bold text-[#792f3b]">
                              {variant.size}
                            </span>
                          </td>
                          <td className="break-all px-5 py-5 text-[#302c29]">
                            {variant.sku || "—"}
                          </td>
                          <td className="px-5 py-5">
                            <StockBadge count={variant.stockQuantity} />
                          </td>
                          <td className="px-5 py-5">
                            <input
                              type="number"
                              min="0"
                              step="1"
                              aria-label={`Tồn kho size ${variant.size}`}
                              disabled={processing}
                              value={stockInputs[variant.variantId] ?? ""}
                              onChange={(event) =>
                                setStockInputs((previous) => ({
                                  ...previous,
                                  [variant.variantId]: event.target.value,
                                }))
                              }
                              className="w-24 border border-[#d9d0c0] bg-[#fffdf9] px-3 py-2 text-[#1c1b19] outline-none focus:border-[#792f3b] disabled:opacity-50"
                            />
                          </td>
                          <td className="px-5 py-5">
                            <div className="flex gap-4">
                              <button
                                type="button"
                                disabled={processing}
                                onClick={() => handleUpdateStock(variant)}
                                className="font-bold text-[#465743] hover:underline disabled:opacity-50"
                              >
                                Lưu
                              </button>
                              <button
                                type="button"
                                disabled={processing}
                                onClick={() => handleDeleteVariant(variant)}
                                className="font-bold text-[#792f3b] hover:underline disabled:opacity-50"
                              >
                                Xóa
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <aside className="space-y-5">
              <section className="border border-[#d9d0c0] bg-[#fffdf9] p-5 sm:p-6">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.1em] text-[#792f3b]">
                  ADD VARIANT
                </p>
                <h2 className="mb-6 text-xl font-bold tracking-normal">
                  Thêm kích cỡ
                </h2>
                <form onSubmit={handleCreateVariant} className="space-y-5">
                  <div>
                    <label
                      htmlFor="variant-size"
                      className="mb-2 block text-sm font-semibold"
                    >
                      Kích cỡ
                    </label>
                    <select
                      id="variant-size"
                      name="size"
                      value={form.size}
                      onChange={handleFormChange}
                      disabled={processing}
                      className={fieldClass}
                    >
                      {SIZES.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="variant-sku"
                      className="mb-2 block text-sm font-semibold"
                    >
                      SKU biến thể *
                    </label>
                    <input
                      id="variant-sku"
                      name="sku"
                      type="text"
                      required
                      maxLength={100}
                      value={form.sku}
                      onChange={handleFormChange}
                      placeholder={`${product.sku}-${form.size}`}
                      disabled={processing}
                      className={fieldClass}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="variant-stock"
                      className="mb-2 block text-sm font-semibold"
                    >
                      Số lượng tồn kho *
                    </label>
                    <input
                      id="variant-stock"
                      name="stockQuantity"
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={form.stockQuantity}
                      onChange={handleFormChange}
                      disabled={processing}
                      className={fieldClass}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={processing}
                    className="w-full bg-[#792f3b] px-5 py-4 text-sm font-bold text-white hover:bg-[#5c202b] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {processing ? "Đang xử lý..." : "Thêm kích cỡ →"}
                  </button>
                </form>
              </section>
              <section className="border border-[#d9d0c0] bg-[#fffdf9] p-5 text-sm leading-7 text-[#68635c]">
                Tồn kho được lưu riêng cho từng size. Khi cập nhật, hệ thống sẽ
                gọi API tồn kho của Spring Boot và tải lại số lượng thực tế.
              </section>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
