"use client";

import { useEffect, useState } from "react";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { productSchema, ProductFormData } from "../schemas/product.schema";
import { Product } from "../types/admin-products.types";
import { useModalStore } from "@/store/useModalStore";
import { toast } from "sonner";
import { AppButton } from "@/components/common/AppButton";
import { FormInput } from "@/components/common/FormInput";
import { FormTextarea } from "@/components/common/FormTextarea";
import { FormSelect } from "@/components/common/FormSelect";
import { ImageDropzone } from "./ImageUpload";
import { IntentMultiSelect } from "./IntentMultiSelect";
import { updateProduct } from "@/lib/db/products";
import type { IntentType } from "@/lib/db/types";
import type { Resolver } from "react-hook-form";

interface EditProductModalProps {
  data: { product: Product; onSuccess?: () => void };
}

export function EditProductModal({ data }: EditProductModalProps) {
  const { close } = useModalStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState(data.product.imageUrl || "");
  const [selectedIntents, setSelectedIntents] = useState<string[]>(data.product.intents || []);

  const resolver = zodResolver(productSchema) as unknown as Resolver<ProductFormData>;

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
    reset,
  } = useForm<ProductFormData>({
    resolver,
    defaultValues: {
      name: data.product.name,
      description: data.product.description,
      price: data.product.price,
      beneficiaries: data.product.beneficiaries,
      location: data.product.location,
      intents: data.product.intents || [],
      imageUrl: data.product.imageUrl || "",
    },
  });

  useEffect(() => {
    if (data.product) {
      reset({
        name: data.product.name,
        description: data.product.description,
        price: data.product.price,
        beneficiaries: data.product.beneficiaries,
        location: data.product.location,
        intents: data.product.intents || [],
        imageUrl: data.product.imageUrl || "",
      });
      setImageUrl(data.product.imageUrl || "");
      setSelectedIntents(data.product.intents || []);
    }
  }, [data.product, reset]);

  const onSubmit: SubmitHandler<ProductFormData> = async (formData) => {
    try {
      setIsSubmitting(true);

      await updateProduct(data.product.id, {
        name: formData.name,
        description: formData.description,
        price: Number(formData.price),
        location: formData.location,
        beneficiaries: formData.beneficiaries,
        intents: selectedIntents as IntentType[],
        imageUrl: imageUrl || null,
      });

      toast.success("تم تحديث المنتج بنجاح");
      data.onSuccess?.();
      close();
    } catch {
      toast.error("حدث خطأ، تحقق من اتصالك وحاول مرة أخرى");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <FormInput 
        name="name" 
        label="الاسم" 
        register={register} 
        error={errors.name} 
        placeholder="أدخل اسم المنتج"
      />
      
      <FormTextarea 
        name="description" 
        label="الوصف" 
        register={register} 
        error={errors.description} 
        rows={4} 
        placeholder="أدخل وصف المنتج"
      />
      
      <div className="grid grid-cols-2 gap-4">
        <FormInput 
          name="price" 
          label="السعر" 
          type="number" 
          register={register} 
          error={errors.price} 
          placeholder="أدخل السعر"
        />
        
        <FormInput 
          name="beneficiaries" 
          label="المستفيدين" 
          register={register} 
          error={errors.beneficiaries} 
          placeholder="أدخل المستفيدين"
        />
      </div>
      
      <FormSelect
        name="location"
        label="الموقع"
        register={register}
        error={errors.location}
        options={[
          { value: "INSIDE_EGYPT", label: "داخل مصر" },
          { value: "OUTSIDE_EGYPT", label: "خارج مصر" },
        ]}
      />

      <IntentMultiSelect
        value={selectedIntents}
        onChange={(intents) => {
          setSelectedIntents(intents);
          setValue("intents", intents);
        }}
        error={errors.intents}
        label="النية"
      />

      <div className="space-y-2">
        <label className="text-medium-medium! text-title">صورة المنتج</label>
        
        <div className="flex gap-4 items-start">
          {imageUrl && (
            <div className="flex-shrink-0">
              <div className="relative w-24 h-24 rounded-lg overflow-hidden bg-gray-100 border border-border">
                <img 
                  src={imageUrl} 
                  alt="Current product" 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    console.error("Failed to load image:", imageUrl);
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setImageUrl("");
                  setValue("imageUrl", "");
                }}
                className="text-red-500 text-xs hover:text-red-600 mt-1 block"
              >
                إزالة
              </button>
            </div>
          )}

          <div className="border-2 border-dashed border-border rounded-lg p-4 hover:border-primary transition-colors flex-1">
            <ImageDropzone
              onUploadingChange={setUploading}
              onUploaded={(url) => {
                setImageUrl(url);
                setValue("imageUrl", url);
              }}
            />
          </div>
        </div>
      </div>

      <div className="flex gap-2 justify-end pt-4">
        <AppButton type="button" appVariant="secondary" onClick={close}>
          إلغاء
        </AppButton>
        <AppButton type="submit" isLoading={isSubmitting || uploading}>
          {uploading ? "جاري رفع الصورة..." : isSubmitting ? "جاري الحفظ..." : "حفظ التغييرات"}
        </AppButton>
      </div>
    </form>
  );
}