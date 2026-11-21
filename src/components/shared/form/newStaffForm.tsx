"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";
import { staffCreateSchema } from "@/server/validators";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type StaffFormValues = z.infer<typeof staffCreateSchema>;

type Option = { id: number; label: string };

const EMPTY = "—";

// Descriptions are shown on the role cards. Check them against what each
// role can actually do in your system before shipping.
const ROLE_OPTIONS: {
  value: StaffFormValues["role"];
  label: string;
  description: string;
}[] = [
  {
    value: "office",
    label: "Office",
    description:
      "Handles day-to-day administrative work and keeps office records",
  },
  {
    value: "lab",
    label: "Lab",
    description: "Runs lab tests and records the results",
  },
  {
    value: "scientist",
    label: "Scientist",
    description: "Analyses samples and results and reports findings",
  },
  {
    value: "info",
    label: "Information",
    description: "Manages and shares information for farmers and the public",
  },
  {
    value: "admin",
    label: "Admin",
    description: "Manages staff accounts and system settings",
  },
];

const STEPS: {
  title: string;
  heading: string;
  description: string;
  fields: (keyof StaffFormValues)[];
}[] = [
  {
    title: "Account",
    heading: "Account details",
    description: "Enter the staff member's login details",
    fields: ["name", "email", "password"],
  },
  {
    title: "Role",
    heading: "Role",
    description: "Pick one. The role sets what this person can do in the system",
    fields: ["role", "designation"],
  },
  {
    title: "Location",
    heading: "District and office",
    description: "Assign where this person works",
    fields: ["districtId", "officeId"],
  },
  {
    title: "Review",
    heading: "Review",
    description: "Check the details before creating the account",
    fields: [],
  },
];

const LAST_STEP = STEPS.length - 1;

/** Quiet marker for optional fields, instead of "(optional)" in the label. */
function Optional() {
  return <span className="font-normal text-muted-foreground">Optional</span>;
}

interface NewStaffFormProps {
  /** Districts to choose from, e.g. [{ id: 1, label: "Kathmandu" }]. */
  districts?: Option[];
  /** Offices to choose from. */
  offices?: Option[];
  /** Called after a successful create. Defaults to navigating back. */
  onSuccess?: () => void;
}

export default function NewStaffForm({
  districts = [],
  offices = [],
  onSuccess,
}: NewStaffFormProps) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<StaffFormValues>({
    resolver: zodResolver(staffCreateSchema),
    defaultValues: {
      email: "",
      name: "",
      password: "",
      role: undefined,
      districtId: undefined,
      officeId: undefined,
      designation: "",
    },
  });

  async function goNext() {
    const valid = await form.trigger(STEPS[step].fields);
    if (valid) setStep((s) => Math.min(s + 1, LAST_STEP));
  }

  function goBack() {
    setStep((s) => Math.max(s - 1, 0));
  }

  async function onSubmit(values: StaffFormValues) {
    setSubmitting(true);
    try {
      const payload = {
        ...values,
        designation: values.designation?.trim() || undefined,
      };

      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => null);

      if (!res.ok) {
        const message =
          json?.error?.message ??
          json?.message ??
          "Could not create staff member";
        toast.error(message);
        return;
      }

      toast.success("Staff member created");
      form.reset();
      if (onSuccess) onSuccess();
      else {
        router.push("/admin/staff");
        router.refresh();
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  // Enter key on steps 1-3 moves forward; only the last step saves.
  function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step < LAST_STEP) {
      void goNext();
      return;
    }
    void form.handleSubmit(onSubmit)(e);
  }

  const current = STEPS[step];
  const values = form.getValues();

  const reviewRows: { section: string; rows: [string, string][] }[] = [
    {
      section: "Account",
      rows: [
        ["Full name", values.name || EMPTY],
        ["Email", values.email || EMPTY],
        ["Password", values.password ? "••••••••" : EMPTY],
      ],
    },
    {
      section: "Role",
      rows: [
        [
          "Role",
          ROLE_OPTIONS.find((r) => r.value === values.role)?.label ?? EMPTY,
        ],
        ["Designation", values.designation?.trim() || EMPTY],
      ],
    },
    {
      section: "Location",
      rows: [
        [
          "District",
          districts.find((d) => d.id === values.districtId)?.label ?? EMPTY,
        ],
        [
          "Office",
          offices.find((o) => o.id === values.officeId)?.label ?? EMPTY,
        ],
      ],
    },
  ];

  return (
    <div className="mx-auto w-full max-w-2xl rounded-xl border bg-card p-6 sm:p-8">
      {/* Progress: the steps are a real sequence, so they are numbered */}
      <ol className="flex items-center">
        {STEPS.map((s, i) => {
          const active = i === step;
          const done = i < step;
          const last = i === LAST_STEP;
          return (
            <li
              key={s.title}
              className={cn("flex items-center", !last && "flex-1")}
            >
              <button
                type="button"
                disabled={i > step || submitting}
                onClick={() => setStep(i)}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-md text-sm outline-none transition-colors",
                  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
                  active
                    ? "text-foreground"
                    : done
                      ? "text-foreground/70 hover:text-foreground"
                      : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full text-xs font-medium tabular-nums transition-colors",
                    active && "bg-primary text-primary-foreground",
                    done && "bg-muted text-foreground",
                    !active && !done && "border",
                  )}
                >
                  {done ? (
                    <Check className="size-4" strokeWidth={1.5} />
                  ) : (
                    i + 1
                  )}
                </span>
                {/* On small screens only the current step shows its name */}
                <span className={cn("font-medium", !active && "sr-only sm:not-sr-only")}>
                  {s.title}
                </span>
              </button>
              {!last && (
                <span
                  aria-hidden
                  className={cn(
                    "mx-3 h-px flex-1 transition-colors",
                    done ? "bg-foreground/30" : "bg-border",
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>

      <div className="mb-6 mt-8">
        <h2 id="staff-step-heading" className="text-lg font-medium">
          {current.heading}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {current.description}
        </p>
      </div>

      <form id="new-staff-form" onSubmit={handleFormSubmit} noValidate>
        <FieldGroup
          key={step}
          className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300 motion-reduce:animate-none"
        >
          {/* Step 1: Account */}
          {step === 0 && (
            <>
              <Controller
                name="name"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="staff-name">Full name</FieldLabel>
                    <Input
                      {...field}
                      id="staff-name"
                      placeholder="Sita Sharma"
                      autoComplete="off"
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />

              <Controller
                name="email"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="staff-email">Email</FieldLabel>
                    <Input
                      {...field}
                      id="staff-email"
                      type="email"
                      placeholder="sita@example.gov.np"
                      autoComplete="off"
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />

              <Controller
                name="password"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="staff-password">
                      Temporary password
                    </FieldLabel>
                    <Input
                      {...field}
                      id="staff-password"
                      type="password"
                      autoComplete="new-password"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldDescription>At least 8 characters</FieldDescription>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
            </>
          )}

          {/* Step 2: Role */}
          {step === 1 && (
            <>
              <Controller
                name="role"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    {/* Native radios: one choice only, arrow keys move between cards */}
                    <div
                      role="radiogroup"
                      aria-labelledby="staff-step-heading"
                      aria-invalid={fieldState.invalid}
                      className="grid gap-3"
                    >
                      {ROLE_OPTIONS.map((r, i) => (
                        <label
                          key={r.value}
                          className={cn(
                            "group flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors",
                            "hover:bg-muted/50 has-[:checked]:border-primary has-[:checked]:bg-muted/50",
                            "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-card",
                            fieldState.invalid && "border-destructive",
                          )}
                        >
                          <input
                            type="radio"
                            className="peer sr-only"
                            name={field.name}
                            value={r.value}
                            checked={field.value === r.value}
                            onChange={() => field.onChange(r.value)}
                            onBlur={field.onBlur}
                            ref={i === 0 ? field.ref : undefined}
                          />
                          <span
                            aria-hidden
                            className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border transition-colors peer-checked:border-primary peer-checked:bg-primary"
                          >
                            <span className="size-1.5 scale-0 rounded-full bg-primary-foreground transition-transform group-has-[:checked]:scale-100" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-medium">
                              {r.label}
                            </span>
                            <span className="mt-1 block text-sm text-muted-foreground">
                              {r.description}
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
            </>
          )}

          {/* Step 3: District & Office */}
          {step === 2 && (
            <div className="grid gap-6 sm:grid-cols-2">
              <Controller
                name="districtId"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="staff-district">
                      District <Optional />
                    </FieldLabel>
                    <Select
                      name={field.name}
                      value={field.value?.toString() ?? ""}
                      onValueChange={(v) => field.onChange(Number(v))}
                    >
                      <SelectTrigger
                        id="staff-district"
                        className="w-full"
                        aria-invalid={fieldState.invalid}
                      >
                        <SelectValue placeholder="Select district" />
                      </SelectTrigger>
                      <SelectContent>
                        {districts.map((d) => (
                          <SelectItem key={d.id} value={d.id.toString()}>
                            {d.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />

              <Controller
                name="officeId"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="staff-office">
                      Office <Optional />
                    </FieldLabel>
                    <Select
                      name={field.name}
                      value={field.value?.toString() ?? ""}
                      onValueChange={(v) => field.onChange(Number(v))}
                    >
                      <SelectTrigger
                        id="staff-office"
                        className="w-full"
                        aria-invalid={fieldState.invalid}
                      >
                        <SelectValue placeholder="Select office" />
                      </SelectTrigger>
                      <SelectContent>
                        {offices.map((o) => (
                          <SelectItem key={o.id} value={o.id.toString()}>
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
            </div>
          )}

          {/* Step 4: Review, laid out like a record */}
          {step === LAST_STEP && (
            <div className="divide-y rounded-lg border">
              {reviewRows.map((group) => (
                <section key={group.section} className="p-4">
                  <h3 className="text-sm font-medium">{group.section}</h3>
                  <dl className="mt-3 space-y-2">
                    {group.rows.map(([label, value]) => (
                      <div
                        key={label}
                        className="flex items-baseline justify-between gap-4 text-sm"
                      >
                        <dt className="shrink-0 text-muted-foreground">
                          {label}
                        </dt>
                        <dd
                          className={cn(
                            "min-w-0 break-words text-right",
                            value === EMPTY
                              ? "text-muted-foreground"
                              : "font-medium",
                          )}
                        >
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </div>
          )}
        </FieldGroup>

        {/* Navigation */}
        <div className="mt-8 flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={goBack}
            disabled={step === 0 || submitting}
          >
            Back
          </Button>

          {step < LAST_STEP ? (
            <Button key="next" type="button" onClick={goNext}>
              Next
            </Button>
          ) : (
            <Button key="save" type="submit" disabled={submitting}>
              {submitting ? "Creating…" : "Create staff member"}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
