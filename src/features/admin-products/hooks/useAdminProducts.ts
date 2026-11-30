import { useState, useEffect, useCallback, useMemo } from "react";
import { listProducts } from "@/lib/db/products";
import { Product } from "../types/admin-products.types";

export function useAdminProducts() {
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRows, setSelectedRows] = useState<string[]>([]);

  const itemsPerPage = 10;

  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    try {
      const docs = await listProducts();
      setAllProducts(
        docs.map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          price: p.price,
          location: p.location,
          beneficiaries: p.beneficiaries,
          intents: p.intents || [],
          imageUrl: p.imageUrl,
          rating: p.averageRating ?? 0,
          reviewsCount: p.reviewsCount ?? 0,
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
        }))
      );
    } catch {
      setAllProducts([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const totalPages = Math.max(1, Math.ceil(allProducts.length / itemsPerPage));

  // لو اتحذف آخر منتج في آخر صفحة نرجع صفحة
  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const products = useMemo(
    () => allProducts.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
    [allProducts, currentPage]
  );

  const handleSelectAll = useCallback((checked: boolean) => {
    setSelectedRows(checked ? products.map((p) => p.id) : []);
  }, [products]);

  const handleSelectRow = useCallback((id: string, checked: boolean) => {
    setSelectedRows((prev) => (checked ? [...prev, id] : prev.filter((x) => x !== id)));
  }, []);

  const refetch = useCallback(() => fetchProducts(), [fetchProducts]);

  return {
    products,
    isLoading,
    selectedRows,
    currentPage,
    totalPages,
    itemsPerPage,
    setCurrentPage,
    handleSelectAll,
    handleSelectRow,
    refetch,
  };
}
