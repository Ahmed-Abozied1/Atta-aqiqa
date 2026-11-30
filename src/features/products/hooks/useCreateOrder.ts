import { useState } from "react";
import { createOrder as createOrderDoc } from "@/lib/db/orders";
import type { IntentType, OrderDoc } from "@/lib/db/types";

export interface CreateOrderPayload {
  productId: string;
  intent: string;
  beneficiaryName: string;
  phone: string;
  quantity: number;
}

interface UseCreateOrderReturn {
  createOrder: (payload: CreateOrderPayload) => Promise<OrderDoc | false>;
  isSubmitting: boolean;
  error: string | null;
}

export function useCreateOrder(): UseCreateOrderReturn {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createOrder = async (payload: CreateOrderPayload) => {
    setIsSubmitting(true);
    setError(null);

    try {
      // السعر بيتحسب من سعر المنتج في Firestore (والـ rules بتتأكد منه)
      return await createOrderDoc({
        productId: payload.productId,
        intent: payload.intent as IntentType,
        beneficiaryName: payload.beneficiaryName,
        phone: payload.phone,
        quantity: payload.quantity,
      });
    } catch (err) {
      console.error("Error creating order:", err);
      const message = err instanceof Error && err.message === "المنتج غير موجود" ? err.message : "فشل في إنشاء الطلب";
      setError(message);
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  return { createOrder, isSubmitting, error };
}
