"use client";

import { useSearchParams } from "next/navigation";
import { AdminAuthLayout } from "./AdminAuthLayout";
import { ResetPasswordForm } from "../../forms/ResetPasswordForm";

export const ResetPasswordContent = () => {
    const searchParams = useSearchParams();
    // Firebase بيبعت oobCode في اللينك
    const oobCode = searchParams.get("oobCode") || searchParams.get("token") || undefined;

    return (
        <AdminAuthLayout
            title="إعادة تعيين كلمة المرور"
            description="يرجى إدخال كلمة مرور جديدة لحسابك." >
            <ResetPasswordForm token={oobCode} role="ADMIN" />
        </AdminAuthLayout>
    );
};
