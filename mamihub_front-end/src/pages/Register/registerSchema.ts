import { z } from "zod";

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, "Vui lòng nhập họ và tên."),
    email: z.string().trim().pipe(z.email("Vui lòng nhập email hợp lệ.")),
    password: z.string().min(8, "Mật khẩu cần ít nhất 8 ký tự."),
    confirmPassword: z.string().min(1, "Vui lòng nhập lại mật khẩu."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    error: "Mật khẩu xác nhận chưa khớp. Vui lòng nhập lại.",
    path: ["confirmPassword"],
  });

export type RegisterValues = z.infer<typeof registerSchema>;
