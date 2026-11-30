import { useState, useEffect, useCallback, useMemo } from "react";
import { listAllReviews, setReviewApproved, deleteReview, createReview, type CreateReviewInput } from "@/lib/db/reviews";
import type { ReviewDoc } from "@/lib/db/types";
import { Review } from "../types/review.types";

const mapReview = (r: ReviewDoc): Review => ({
  id: r.id,
  rating: r.rating,
  comment: r.comment ?? "",
  isApproved: !!r.isApproved,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
  guestName: r.name,
  guestImage: r.image,
  userId: r.userId,
  productId: r.productId,
  user: null,
  product: { name: r.productName ?? "" },
});

export function useAdminReviews() {
  // كل التقييمات بتتحمل مرة واحدة (حد 500) والفلترة/الصفحات على الجهاز
  const [allReviews, setAllReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [ratingFilter, setRatingFilter] = useState<string>("all");
  const [approvalStatus, setApprovalStatus] = useState<string>("all");

  const itemsPerPage = 10;

  const fetchReviews = useCallback(async () => {
    setIsLoading(true);
    try {
      const docs = await listAllReviews();
      setAllReviews(docs.map(mapReview));
    } catch (error) {
      console.error("Error fetching reviews:", error);
      setAllReviews([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return allReviews.filter((r) => {
      if (ratingFilter !== "all" && r.rating !== Number(ratingFilter)) return false;
      if (approvalStatus === "approved" && !r.isApproved) return false;
      if (approvalStatus === "pending" && r.isApproved) return false;
      if (term) {
        const hay = `${r.guestName ?? ""} ${r.comment ?? ""} ${r.product.name ?? ""}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [allReviews, searchTerm, ratingFilter, approvalStatus]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const reviews = useMemo(
    () => filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
    [filtered, currentPage]
  );

  const setApproved = async (id: string, approved: boolean) => {
    try {
      await setReviewApproved(id, approved);
      setAllReviews((prev) => prev.map((r) => (r.id === id ? { ...r, isApproved: approved } : r)));
      return true;
    } catch (error) {
      console.error("Error updating review:", error);
      return false;
    }
  };

  const handleApprove = (id: string) => setApproved(id, true);
  const handleReject = (id: string) => setApproved(id, false);

  const handleDelete = async (id: string) => {
    try {
      await deleteReview(id);
      setAllReviews((prev) => prev.filter((r) => r.id !== id));
      return true;
    } catch (error) {
      console.error("Error deleting review:", error);
      return false;
    }
  };

  /** تقييم يضيفه الأدمن يدوياً (مثلاً من فيسبوك) — بيتسجل معتمد على طول */
  const handleCreate = async (input: Omit<CreateReviewInput, "approved">) => {
    try {
      await createReview({ ...input, approved: true });
      await fetchReviews();
      return true;
    } catch (error) {
      console.error("Error creating review:", error);
      return false;
    }
  };

  const refetch = useCallback(() => {
    fetchReviews();
  }, [fetchReviews]);

  return {
    reviews,
    isLoading,
    currentPage,
    totalPages,
    totalReviews: filtered.length,
    searchTerm,
    ratingFilter,
    approvalStatus,
    setCurrentPage,
    setSearchTerm,
    setRatingFilter,
    setApprovalStatus,
    handleApprove,
    handleReject,
    handleDelete,
    handleCreate,
    refetch,
    itemsPerPage,
  };
}
