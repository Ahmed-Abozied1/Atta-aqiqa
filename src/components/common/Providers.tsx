'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { AuthProvider } from '@/lib/auth/AuthProvider';
import type { ProductDoc } from '@/lib/db/types';

export function Providers({ children, initialProducts }: { children: React.ReactNode; initialProducts?: ProductDoc[] }) {
    const [queryClient] = useState(() => {
        const qc =
            new QueryClient({
                defaultOptions: {
                    queries: {
                        staleTime: 60 * 1000,
                        refetchOnWindowFocus: false
                    },
                },
            });
        // المنتجات بتيجي جاهزة من وقت الـ build (متكتبة في الـ HTML) فبتظهر فورًا
        // من غير ما تستنى Firebase يحمّل — وبعدها بتتحدث من Firestore في الخلفية
        // (updatedAt: 0 = اعتبرها قديمة واعمل refetch على طول)
        if (initialProducts?.length) qc.setQueryData(['products'], initialProducts, { updatedAt: 0 });
        return qc;
    });

    return (
        <QueryClientProvider client={queryClient}>
            <AuthProvider>{children}</AuthProvider>
        </QueryClientProvider>
    );
}