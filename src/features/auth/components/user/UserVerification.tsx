"use client";

import { useModalStore } from "@/store/useModalStore";
import { AuthLayout } from "../AuthLayout";
import { VerificationForm } from "../../forms/VerificationForm";

export const UserVerification = () => {
  const { data } = useModalStore();
  const email = data?.email;

  return (
    <AuthLayout
      title="التحقق من بريدك الإلكتروني"
      subtitle={
        <div className="flex flex-col items-center">
          <p>أرسلنا رابط تحقق إلى بريدك</p>
          {email && (
            <div className="flex items-center justify-center whitespace-nowrap md:whitespace-nowrap mt-2">
              <span className="text-secondary mx-2 font-bold">{email}</span>
            </div>
          )}
          <p className="mt-2">افتح الرابط ثم اضغط &quot;تم التحقق&quot;</p>
        </div>
      }
    >
      <VerificationForm email={email} />
    </AuthLayout>
  );
};
