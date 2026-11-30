import { Suspense } from "react";
import { ResetPasswordContent } from "@/features/auth/components/admin/ResetPasswordContent";

const page = () => {
  return (
    <Suspense fallback={null}>
      <ResetPasswordContent />
    </Suspense>
  );
};

export default page;
