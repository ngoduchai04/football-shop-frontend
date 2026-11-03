
import api from "./api";

// ======================================
// LẤY DANH SÁCH SIZE CỦA SẢN PHẨM
// ======================================

export const getAdminVariants = async (productId) => {
  const response = await api.get(
    `/api/products/${productId}/variants`
  );

  return response.data;
};

// ======================================
// THÊM SIZE MỚI CHO SẢN PHẨM
// ======================================

export const createAdminVariant = async (
  productId,
  variantData
) => {
  const response = await api.post(
    `/api/products/${productId}/variants`,
    variantData
  );

  return response.data;
};

// ======================================
// CẬP NHẬT THÔNG TIN BIẾN THỂ
// ======================================

export const updateAdminVariant = async (
  productId,
  variantId,
  variantData
) => {
  const response = await api.put(
    `/api/products/${productId}/variants/${variantId}`,
    variantData
  );

  return response.data;
};

// ======================================
// CẬP NHẬT TỒN KHO
// ======================================

export const updateAdminVariantStock = async (
  variantId,
  stockQuantity
) => {
  const response = await api.put(
    `/api/variants/${variantId}/stock`,
    {
      stockQuantity,
    }
  );

  return response.data;
};

// ======================================
// XÓA BIẾN THỂ
// ======================================

export const deleteAdminVariant = async (
  productId,
  variantId
) => {
  const response = await api.delete(
    `/api/products/${productId}/variants/${variantId}`
  );

  return response.data;
};
