import type { ProductDoc, ReviewDoc } from "@/lib/db/types";

export interface BookingModalData {
  productId: string;
  productName: string;
  price: number;
  location: string;
  intent?: string;
  imageUrl?: string;
  quantity?: number;
}

export interface PhoneObject {
  country: string;
  number: string;
}

// المنتج والتقييم بنفس شكل Firestore
export type Product = ProductDoc;
export type Review = ReviewDoc;
