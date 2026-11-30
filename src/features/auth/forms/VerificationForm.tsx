"use client";

import { useState, useEffect } from "react";
import { AppButton } from "@/components/common/AppButton";
import { useVerification } from "../hooks/useVerification";
import { useResendOTP } from "../hooks/useResendOTP";

interface VerificationFormProps {
  email?: string;
  onSuccess?: () => void;
}

const INITIAL_TIMER = 60;

/**
 * Firebase بيبعت رابط تفعيل على البريد (مش كود) —
 * المستخدم يفتح الرابط وبعدين يضغط "تم التحقق" هنا
 */
export const VerificationForm = ({ onSuccess }: VerificationFormProps) => {
  const [timer, setTimer] = useState(INITIAL_TIMER);
  const { checkVerified, isLoading, error, setError } = useVerification();
  const { resendOTP, isResending } = useResendOTP();

  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => {
      setTimer(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    const success = await checkVerified();
    if (success && onSuccess) {
      onSuccess();
    }
  };

  const handleResend = async () => {
    setTimer(INITIAL_TIMER);
    setError(null);
    await resendOTP();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-6 md:space-y-8 flex flex-col items-center">
      {error && (
        <p className="text-red-500 text-sm text-center animate-in fade-in duration-300">
          {error}
        </p>
      )}

      {timer > 0 ? (
        <div className="bg-[#ECEDEE] px-6 py-2.75 h-10 md:h-12 rounded-full text-loading text-regular-bold md:text-medium-bold flex items-center gap-1 cursor-not-allowed">
          <span>إعادة إرسال الرابط خلال:</span>
          <span>{formatTime(timer)}</span>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleResend}
          disabled={isResending}
          className="bg-[#ECEDEE] px-6 py-2.75 h-10 md:h-12 rounded-full text-loading text-regular-bold md:text-medium-bold flex items-center cursor-pointer hover:opacity-80 transition-opacity disabled:opacity-50"
        >
          {isResending ? "جاري الإرسال..." : "إعادة إرسال الرابط"}
        </button>
      )}

      <AppButton
        type="submit"
        isLoading={isLoading}
      >
        تم التحقق
      </AppButton>
    </form>
  );
};
