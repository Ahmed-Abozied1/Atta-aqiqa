// شكل البيانات في Firestore — المرجع الوحيد لكل الكولكشنز
// التواريخ بتتخزن Timestamp وبتتحول لـ ISO string عند القراءة (toISO في helpers.ts)

export type UserRole = "USER" | "ADMIN" | "STAFF";
export type OrderStatus = "PENDING" | "RECEIVED" | "EXECUTING" | "COMPLETED";
export type IntentType = "ADHIYA" | "BUY" | "AQEEQA" | "NAZR" | "KAFFARA" | "SADAKA";
export type LocationType = "INSIDE_EGYPT" | "OUTSIDE_EGYPT";

/** users/{uid} — uid = Firebase Auth uid */
export interface UserDoc {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  image: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** products/{id} */
export interface ProductDoc {
  id: string;
  name: string;
  slug: string | null;
  description: string;
  price: number;
  location: LocationType;
  beneficiaries: string;
  imageUrl: string | null;
  intents: IntentType[];
  /** عدد ومجموع التقييمات المعتمدة — بيتحدثوا لما الأدمن يعتمد/يحذف تقييم */
  reviewsCount: number;
  ratingSum: number;
  averageRating: number;
  createdAt: string;
  updatedAt: string;
}

/** orders/{orderNumber} — رقم الطلب هو الـ doc id (عداد في counters/orders) */
export interface OrderDoc {
  id: string;
  orderNumber: number;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  productId: string;
  productName: string;
  productImage: string | null;
  productLocation: LocationType | null;
  status: OrderStatus;
  totalPrice: number;
  quantity: number;
  intent: IntentType;
  beneficiaryName: string;
  phone: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

/** reviews/{id} — التقييم مش بيظهر للعامة غير بعد isApproved */
export interface ReviewDoc {
  id: string;
  rating: number;
  comment: string | null;
  productId: string;
  productName: string | null;
  userId: string | null;
  /** اسم/صورة المعروضين (من الحساب أو من بيانات الضيف) */
  name: string;
  image: string | null;
  isGuest: boolean;
  isApproved: boolean;
  createdAt: string;
  updatedAt: string;
}
