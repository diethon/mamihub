import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

export interface ActionValues {
  name: string;
  location: string;
  phone: string;
  address: string;
  instructions: string;
  price: string;
}
export interface ActionField {
  label: string;
  name: keyof ActionValues;
  value: string;
  type?: string;
}
export function DemoActionForm({
  action,
  fields,
  onSubmit,
  children,
  pending,
}: {
  action: string;
  fields: ActionField[];
  onSubmit: (values: ActionValues) => void | Promise<void>;
  pending?: boolean;
  children?: React.ReactNode;
}) {
  const schema = z
    .object({
      name: z.string().trim(),
      location: z.string().trim(),
      phone: z.string().trim(),
      address: z.string().trim(),
      instructions: z.string().trim(),
      price: z.string().trim(),
    })
    .superRefine((values, context) => {
      const error = (field: keyof ActionValues, message: string) =>
        context.addIssue({ code: "custom", path: [field], message });
      if (
        (action === "edit-profile" || action === "edit-address") &&
        values.name.length < 2
      )
        error("name", "Nhập tên có ít nhất 2 ký tự.");
      if (action === "edit-address") {
        if (!/^[0-9+ ]{9,15}$/.test(values.phone))
          error("phone", "Nhập số điện thoại hợp lệ.");
        if (values.address.length < 8)
          error("address", "Nhập địa chỉ nhận hàng đầy đủ.");
      }
      if (
        action === "offer" &&
        (!/^\d+$/.test(values.price) ||
          Number(values.price) <= 0 ||
          Number(values.price) > 100000000)
      )
        error("price", "Nhập giá đề nghị từ 1 đến 100.000.000đ.");
    });
  const defaults: ActionValues = {
    name: "",
    location: "",
    phone: "",
    address: "",
    instructions: "",
    price: "",
  };
  fields.forEach((field) => {
    defaults[field.name] = field.value;
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ActionValues>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });
  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
      {fields.map((field) => (
        <div key={field.name} className="space-y-2">
          <Label htmlFor={`action-${field.name}`}>{field.label}</Label>
          <Input
            id={`action-${field.name}`}
            type={field.type ?? "text"}
            {...register(field.name)}
            aria-invalid={Boolean(errors[field.name])}
            aria-describedby={
              errors[field.name] ? `action-${field.name}-error` : undefined
            }
          />
          {errors[field.name] && (
            <p
              id={`action-${field.name}-error`}
              role="alert"
              className="text-sm text-destructive"
            >
              {errors[field.name]?.message}
            </p>
          )}
        </div>
      ))}
      {children}
      <Button type="submit" disabled={pending || isSubmitting}>{pending || isSubmitting ? 'Đang lưu...' : 'Xác nhận'}</Button>
    </form>
  );
}
