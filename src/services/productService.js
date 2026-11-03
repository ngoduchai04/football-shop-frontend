
import api from "./api";

// Lấy danh sách sản phẩm
export const getAllProducts = async () => {
  const response = await api.get("/api/products");
  return response.data;
};

// Lấy chi tiết sản phẩm theo ID
export const getProductById = async (id) => {
  const response = await api.get(`/api/products/${id}`);
  return response.data;
};

// Lấy các kích cỡ của sản phẩm
export const getProductVariants = async (productId) => {
  const response = await api.get(
    `/api/products/${productId}/variants`
  );
  return response.data;
};
