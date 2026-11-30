import { useState } from "react";
import { toast } from "sonner";
import { createReview as createReviewDoc } from "@/lib/db/reviews";

interface CreateReviewArgs {
  productId: string;
  productName?: string | null;
  rating: number;
  comment: string;
  /** اسم الضيف (لو مش مسجّل دخول) */
  guestName?: string;
}

export function useCreateReview(onSuccess?: () => void) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createReview = async ({ productId, productName, rating, comment, guestName }: CreateReviewArgs): Promise<string | null> => {
    setError(null);
    setIsSubmitting(true);

    try {
      const id = await createReviewDoc({
        productId,
        productName: productName ?? null,
        rating,
        comment,
        ...(guestName ? { name: guestName } : {}),
      });

      // التقييم بيظهر بعد موافقة الإدارة
      toast.success("تم إرسال تقييمك بنجاح، وسيظهر بعد مراجعته من الإدارة");
      onSuccess?.();
      return id;
    } catch (err) {
      console.error("Error creating review:", err);
      const errorMessage = "فشل في إضافة التقييم";
      setError(errorMessage);
      toast.error(errorMessage);
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };

  return { createReview, isSubmitting, error };
}
