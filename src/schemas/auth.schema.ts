import {z} from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "البريد الإلكتروني مطلوب")
    .pipe(z.email("يرجى إدخال بريد إلكتروني صحيح")),
  password: z
    .string()
    .min(1, "كلمة المرور مطلوبة")
    .min(6, "كلمة المرور يجب ألا تقل عن 6 أحرف"),
});

// استخراج الـ Type تلقائياً من الـ Schema
export type LoginFormData = z.infer<typeof loginSchema>;
