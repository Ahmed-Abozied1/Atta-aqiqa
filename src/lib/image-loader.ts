"use client";

// loader لـ next/image في الموقع الـ static (مفيش سيرفر يصغّر الصور):
// صور Cloudinary بتتطلب بالمقاس المناسب للشاشة وبأخف صيغة يدعمها المتصفح (AVIF/WebP)
// — صورة المنتج بتنزل ~15KB بدل مئات الـ KB. أي صورة تانية (محلية) بترجع زي ما هي.
export default function imageLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  const marker = "/image/upload/";
  if (src.startsWith("https://res.cloudinary.com/") && src.includes(marker)) {
    const [head, tail] = src.split(marker);
    const t = `f_auto,q_${quality ?? "auto"},c_limit,w_${width}`;
    return `${head}${marker}${t}/${tail}`;
  }
  return src;
}
