
import api from "./api";

// Lấy danh sách sản phẩm
export const getAdminProducts = async () => {
  const response = await api.get("/api/products");
  return response.data;
};

// Lấy chi tiết một sản phẩm
export const getAdminProductById = async (productId) => {
  const response = await api.get(
    `/api/products/${productId}`
  );

  return response.data;
};

// Thêm sản phẩm
export const createAdminProduct = async (productData) => {
  const response = await api.post(
    "/api/products",
    productData
  );

  return response.data;
};

// Cập nhật sản phẩm
export const updateAdminProduct = async (
  productId,
  productData
) => {
  const response = await api.put(
    `/api/products/${productId}`,
    productData
  );

  return response.data;
};

// Xóa mềm sản phẩm
export const deleteAdminProduct = async (productId) => {
  const response = await api.delete(
    `/api/products/${productId}`
  );

  return response.data;
};

// Lấy danh sách size
export const getAdminProductVariants = async (productId) => {
  const response = await api.get(
    `/api/products/${productId}/variants`
  );

  return response.data;
};
