"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";
import { farmerRegistrationSchema } from "@/server/validators";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Field,
  FieldContent,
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

/**
 * The form asks for the 10-digit local number (98XXXXXXXX).
 * "+977" is added on submit so it matches the server's E.164 rule.
 */
const farmerFormSchema = farmerRegistrationSchema.extend({
  phone: z
    .string()
    .regex(/^9[6-8]\d{8}$/, "Enter a 10-digit mobile number starting with 96, 97 or 98"),
});

type FarmerFormInput = z.input<typeof farmerFormSchema>;
type FarmerFormOutput = z.output<typeof farmerFormSchema>;

type Option = { id: number; label: string };
type MunicipalityOption = Option & { districtId: number };

const EMPTY = "—";

const LANGUAGE_OPTIONS = [
  { value: "ne", label: "Nepali (नेपाली)" },
  { value: "en", label: "English" },
] as const;

const STEPS: {
  title: string;
  heading: string;
  description: string;
  fields: (keyof FarmerFormInput)[];
}[] = [
  {
    title: "Personal",
    heading: "Personal info",
    description: "Enter the farmer's name and mobile number",
    fields: ["fullName", "phone"],
  },
  {
    title: "Location",
    heading: "Location",
    description: "Where does the farmer live?",
    fields: ["districtId", "municipalityId", "wardNo"],
  },
  {
    title: "Preferences",
    heading: "Preferences",
    description: "Choose the language and whether to send SMS alerts",
    fields: ["language", "smsOptIn"],
  },
  {
    title: "Review",
    heading: "Review",
    description: "Check the details before registering the farmer",
    fields: [],
  },
];

const LAST_STEP = STEPS.length - 1;

/** Quiet marker for optional fields, instead of "(optional)" in the label. */
function Optional() {
  return <span className="font-normal text-muted-foreground">Optional</span>;
}

interface NewFarmerFormProps {
  /** Districts to choose from, e.g. [{ id: 1, label: "Kathmandu" }]. */
  districts?: Option[];
  /** Municipalities; each needs its districtId so the list can be filtered. */
  municipalities?: MunicipalityOption[];
  /** Called after a successful create. Defaults to navigating to redirectTo. */
  onSuccess?: () => void;
  /** Where to go after saving when onSuccess is not given. */
  redirectTo?: string;
}

export default function NewFarmerForm({
  districts = [],
  municipalities = [],
  onSuccess,
  redirectTo = "/farmers",
}: NewFarmerFormProps) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<FarmerFormInput, unknown, FarmerFormOutput>({
    resolver: zodResolver(farmerFormSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      districtId: undefined,
      municipalityId: undefined,
      wardNo: undefined,
      language: "ne",
      smsOptIn: true,
    },
  });

  const selectedDistrictId = form.watch("districtId");
  const filteredMunicipalities = municipalities.filter(
    (m) => m.districtId === selectedDistrictId,
  );

  async function goNext() {
    const valid = await form.trigger(STEPS[step].fields);
    if (valid) setStep((s) => Math.min(s + 1, LAST_STEP));
  }

  function goBack() {
    setStep((s) => Math.max(s - 1, 0));
  }

  async function onSubmit(values: FarmerFormOutput) {
    setSubmitting(true);
    try {
      const payload = { ...values, phone: `+977${values.phone}` };

      // Change this URL if your farmers route lives somewhere else.
      const res = await fetch("/api/farmers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => null);

      if (!res.ok) {
        const message =
          json?.error?.message ?? json?.message ?? "Could not register farmer";
        toast.error(message);
        return;
      }

      toast.success("Farmer registered");
      form.reset();
      if (onSuccess) onSuccess();
      else {
        router.push(redirectTo);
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
      section: "Personal",
      rows: [
        ["Full name", values.fullName || EMPTY],
        ["Phone", values.phone ? `+977 ${values.phone}` : EMPTY],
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
          "Municipality",
          municipalities.find((m) => m.id === values.municipalityId)?.label ??
            EMPTY,
        ],
        ["Ward", values.wardNo ? String(values.wardNo) : EMPTY],
      ],
    },
    {
      section: "Preferences",
      rows: [
        [
          "Language",
          LANGUAGE_OPTIONS.find((l) => l.value === values.language)?.label ??
            EMPTY,
        ],
        ["SMS alerts", values.smsOptIn ? "On" : "Off"],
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
                <span
                  className={cn(
                    "font-medium",
                    !active && "sr-only sm:not-sr-only",
                  )}
                >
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
        <h2 className="text-lg font-medium">{current.heading}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {current.description}
        </p>
      </div>

      <form id="new-farmer-form" onSubmit={handleFormSubmit} noValidate>
        <FieldGroup
          key={step}
          className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300 motion-reduce:animate-none"
        >
          {/* Step 1: Personal */}
          {step === 0 && (
            <>
              <Controller
                name="fullName"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="farmer-name">Full name</FieldLabel>
                    <Input
                      {...field}
                      id="farmer-name"
                      placeholder="Ram Bahadur Thapa"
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
                name="phone"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="farmer-phone">Mobile number</FieldLabel>
                    <div className="flex gap-2">
                      <span className="flex h-9 shrink-0 items-center rounded-md border bg-muted px-3 text-sm text-muted-foreground">
                        +977
                      </span>
                      <Input
                        {...field}
                        id="farmer-phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        placeholder="9841234567"
                        autoComplete="off"
                        className="tabular-nums"
                        aria-invalid={fieldState.invalid}
                      />
                    </div>
                    <FieldDescription>
                      10 digits, used by the farmer to sign in
                    </FieldDescription>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
            </>
          )}

          {/* Step 2: Location */}
          {step === 1 && (
            <>
              <div className="grid gap-6 sm:grid-cols-2">
                <Controller
                  name="districtId"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="farmer-district">District</FieldLabel>
                      <Select
                        name={field.name}
                        value={field.value?.toString() ?? ""}
                        onValueChange={(v) => {
                          field.onChange(Number(v));
                          // A different district means the old municipality no longer applies.
                          form.setValue("municipalityId", undefined);
                        }}
                      >
                        <SelectTrigger
                          id="farmer-district"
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
                  name="municipalityId"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="farmer-municipality">
                        Municipality <Optional />
                      </FieldLabel>
                      <Select
                        name={field.name}
                        value={field.value?.toString() ?? ""}
                        onValueChange={(v) => field.onChange(Number(v))}
                        disabled={!selectedDistrictId}
                      >
                        <SelectTrigger
                          id="farmer-municipality"
                          className="w-full"
                          aria-invalid={fieldState.invalid}
                        >
                          <SelectValue
                            placeholder={
                              selectedDistrictId
                                ? "Select municipality"
                                : "Select a district first"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {filteredMunicipalities.map((m) => (
                            <SelectItem key={m.id} value={m.id.toString()}>
                              {m.label}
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

              <Controller
                name="wardNo"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="farmer-ward">
                      Ward number <Optional />
                    </FieldLabel>
                    <Input
                      id="farmer-ward"
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      type="number"
                      min={1}
                      max={35}
                      placeholder="1 to 35"
                      className="tabular-nums"
                      value={field.value ?? ""}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value === ""
                            ? undefined
                            : Number(e.target.value),
                        )
                      }
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
            </>
          )}

          {/* Step 3: Preferences */}
          {step === 2 && (
            <>
              <Controller
                name="language"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="farmer-language">Language</FieldLabel>
                    <Select
                      name={field.name}
                      value={field.value ?? "ne"}
                      onValueChange={field.onChange}
                    >
                      <SelectTrigger
                        id="farmer-language"
                        className="w-full"
                        aria-invalid={fieldState.invalid}
                      >
                        <SelectValue placeholder="Select language" />
                      </SelectTrigger>
                      <SelectContent>
                        {LANGUAGE_OPTIONS.map((l) => (
                          <SelectItem key={l.value} value={l.value}>
                            {l.label}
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
                name="smsOptIn"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field
                    orientation="horizontal"
                    data-invalid={fieldState.invalid}
                  >
                    <FieldContent>
                      <FieldLabel htmlFor="farmer-sms">SMS alerts</FieldLabel>
                      <FieldDescription>
                        Send notices, advisories and early warnings by SMS
                      </FieldDescription>
                    </FieldContent>
                    <Switch
                      id="farmer-sms"
                      name={field.name}
                      checked={field.value ?? true}
                      onCheckedChange={field.onChange}
                    />
                  </Field>
                )}
              />
            </>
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
              {submitting ? "Registering…" : "Register farmer"}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
