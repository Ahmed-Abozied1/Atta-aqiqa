// features/admin-products/components/ImageUpload.tsx
"use client";

import { useState, useRef } from "react";
import { Label } from "@/components/ui/label";
import { Upload, X, Loader2, Link2 } from "lucide-react";
import Image from "next/image";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { uploadImage } from "@/lib/upload";

/**
 * منطقة رفع صورة (سحب وإفلات / اختيار ملف / لصق رابط) — بترفع على Cloudinary
 * وبترجّع الرابط النهائي في onUploaded
 */
export function ImageDropzone({
  onUploaded,
  onUploadingChange,
}: {
  onUploaded: (url: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const setUploading = (v: boolean) => {
    setIsUploading(v);
    onUploadingChange?.(v);
  };

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("الملف ده مش صورة");
      return;
    }
    setUploading(true);
    try {
      const url = await uploadImage(file);
      onUploaded(url);
      toast.success("تم رفع الصورة");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "فشل رفع الصورة");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const applyUrl = () => {
    const url = urlInput.trim();
    if (!/^https?:\/\/\S+$/i.test(url)) {
      toast.error("الرابط مش صحيح");
      return;
    }
    onUploaded(url);
    setUrlInput("");
  };

  return (
    <div className="space-y-3">
      <div
        className={cn(
          "flex flex-col items-center justify-center py-6 text-center rounded-lg cursor-pointer transition-colors",
          isDragging && "bg-primary/5"
        )}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files[0];
          if (file && !isUploading) handleFile(file);
        }}
        onClick={() => !isUploading && fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        aria-label="رفع صورة المنتج"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!isUploading) fileInputRef.current?.click();
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
          aria-label="اختر ملف الصورة"
        />
        {isUploading ? (
          <>
            <Loader2 className="w-8 h-8 text-primary animate-spin mb-2" aria-hidden="true" />
            <p className="text-paragraph text-sm">جاري رفع الصورة...</p>
          </>
        ) : (
          <>
            <Upload className="w-8 h-8 text-muted-foreground mb-2" aria-hidden="true" />
            <p className="text-paragraph text-sm mb-2">اسحب وأفلت الصورة هنا أو اضغط للاختيار</p>
            <span className="bg-primary text-white rounded-lg px-4 py-2 text-sm">اختر صورة</span>
            <p className="text-paragraph text-xs mt-2">PNG, JPG, WEBP</p>
          </>
        )}
      </div>

      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
        <Link2 className="w-4 h-4 text-paragraph shrink-0" aria-hidden="true" />
        <input
          type="url"
          dir="ltr"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              applyUrl();
            }
          }}
          placeholder="أو الصق رابط صورة https://..."
          className="flex-1 min-w-0 h-9 rounded-lg border border-border px-3 text-sm outline-none focus:border-primary"
        />
        <button
          type="button"
          onClick={applyUrl}
          disabled={!urlInput.trim()}
          className="h-9 px-3 rounded-lg border border-primary text-primary text-sm disabled:opacity-40"
        >
          استخدام
        </button>
      </div>
    </div>
  );
}

interface ImageUploadProps {
  value?: string;
  onChange: (url: string, file?: File) => void;
  label?: string;
  existingImageUrl?: string;
}

/** رفع صورة مع معاينة — onChange بيرجع رابط Cloudinary النهائي بعد الرفع */
export function ImageUpload({ value, onChange, label, existingImageUrl }: ImageUploadProps) {
  const [preview, setPreview] = useState<string>(value || existingImageUrl || "");

  const handleRemove = () => {
    setPreview("");
    onChange("");
  };

  return (
    <div className="space-y-2">
      {label && <Label className="text-medium-medium! text-title">{label}</Label>}
      <div
        className={cn(
          "relative border-2 border-dashed rounded-lg p-4 transition-colors hover:border-primary border-border",
          preview ? "border-solid" : ""
        )}
      >
        {preview ? (
          <div className="relative">
            <div className="relative aspect-video w-full overflow-hidden rounded-lg">
              <Image src={preview} alt="معاينة المنتج" fill className="object-cover" />
            </div>
            <button
              type="button"
              onClick={handleRemove}
              className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
              aria-label="إزالة الصورة"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <ImageDropzone
            onUploaded={(url) => {
              setPreview(url);
              onChange(url);
            }}
          />
        )}
      </div>
    </div>
  );
}
