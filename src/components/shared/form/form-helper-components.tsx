"use client";
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type IdOption = { id: number; label: string };
export type ValueOption = { value: string; label: string };

export const toOptions = (list: IdOption[]): ValueOption[] =>
  list.map((o) => ({ value: String(o.id), label: o.label }));

export const orDash = (v?: string | number | null) =>
  v === undefined || v === null || v === "" ? "—" : String(v);

export const labelOfId = (list: IdOption[], id?: number) =>
  list.find((o) => o.id === id)?.label ?? "—";

export const labelOfValue = (list: ValueOption[], v?: string) =>
  list.find((o) => o.value === v)?.label ?? "—";

type BaseProps<T extends FieldValues> = {
  control: Control<T, any, any>;
  name: FieldPath<T>;
  label: string;
  description?: string;
};

export function TextField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  placeholder,
  type = "text",
}: BaseProps<T> & { placeholder?: string; type?: string }) {
  const id = `f-${name}`;
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <Input
            {...field}
            id={id}
            type={type}
            value={(field.value as string | undefined) ?? ""}
            placeholder={placeholder}
            autoComplete="off"
            aria-invalid={fieldState.invalid}
          />
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}

export function PhoneField<T extends FieldValues>({
  control,
  name,
  label,
  description,
}: BaseProps<T>) {
  const id = `f-${name}`;
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <div className="flex gap-2">
            <span className="flex h-9 items-center rounded-md border bg-muted px-3 text-sm text-muted-foreground">
              +977
            </span>
            <Input
              {...field}
              id={id}
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="98XXXXXXXX"
              value={(field.value as string | undefined) ?? ""}
              autoComplete="off"
              aria-invalid={fieldState.invalid}
            />
          </div>
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}

export function TextareaField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  placeholder,
  rows = 4,
}: BaseProps<T> & { placeholder?: string; rows?: number }) {
  const id = `f-${name}`;
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <Textarea
            {...field}
            id={id}
            rows={rows}
            value={(field.value as string | undefined) ?? ""}
            placeholder={placeholder}
            aria-invalid={fieldState.invalid}
          />
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}

export function SelectField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  options,
  placeholder = "Select",
  numeric = false,
  disabled,
  onChange,
}: BaseProps<T> & {
  options: ValueOption[];
  placeholder?: string;
  numeric?: boolean;
  disabled?: boolean;
  onChange?: (value: string) => void;
}) {
  const id = `f-${name}`;
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <Select
            name={field.name}
            value={field.value == null ? "" : String(field.value)}
            disabled={disabled}
            onValueChange={(v) => {
              field.onChange(numeric ? Number(v) : v);
              onChange?.(v);
            }}
          >
            <SelectTrigger
              id={id}
              className="w-full"
              aria-invalid={fieldState.invalid}
            >
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}

export function SwitchField<T extends FieldValues>({
  control,
  name,
  label,
  description,
}: BaseProps<T>) {
  const id = `f-${name}`;
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <Field orientation="horizontal">
          <FieldContent>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            {description && <FieldDescription>{description}</FieldDescription>}
          </FieldContent>
          <Switch
            id={id}
            name={field.name}
            checked={Boolean(field.value)}
            onCheckedChange={field.onChange}
          />
        </Field>
      )}
    />
  );
}
export { PhotosField } from "./photo-uploader";
