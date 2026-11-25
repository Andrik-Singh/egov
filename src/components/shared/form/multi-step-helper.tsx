"use client";

import { Fragment, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  get,
  type FieldErrors,
  type FieldPath,
  type FieldValues,
  type UseFormReturn,
} from "react-hook-form";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  ClipboardCheck,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";

export type FormStep<T extends FieldValues> = {
  title: string;
  heading: string;
  description: string;
  icon: LucideIcon;
  fields: FieldPath<T>[];
  content: ReactNode;
};
export type ReviewPhoto = { src: string; alt?: string };
export type ReviewGroup = {
  section: string;
  rows: [string, string][];
  photos?: ReviewPhoto[];
};
interface MultiStepFormProps<
  TIn extends FieldValues,
  TOut extends FieldValues,
> {
  form: UseFormReturn<TIn, unknown, TOut>;
  steps: FormStep<TIn>[];
  review: (values: TIn) => ReviewGroup[];
  onSubmit: (values: TOut) => Promise<unknown>;
  successMessage: string;
  redirectTo: string;
  submitLabel?: string;
  onSuccess?: () => void;
}

export function MultiStepForm<
  TIn extends FieldValues,
  TOut extends FieldValues,
>({
  form,
  steps,
  review,
  onSubmit,
  successMessage,
  redirectTo,
  submitLabel = "Save",
  onSuccess,
}: MultiStepFormProps<TIn, TOut>) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const reviewIndex = steps.length;
  const tabs = [
    ...steps.map((s) => ({ title: s.title, icon: s.icon })),
    { title: "Review", icon: ClipboardCheck },
  ];
  const current = steps[step];

  async function goNext() {
    if (current) {
      const valid = await form.trigger(current.fields);
      if (!valid) return;
    }
    setStep((s) => Math.min(s + 1, reviewIndex));
  }

  async function handleValid(values: TOut) {
    setSubmitting(true);
    try {
      await onSubmit(values);
      toast.success(successMessage);
      form.reset();
      if (onSuccess) onSuccess();
      else {
        router.push(redirectTo);
        router.refresh();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  function handleInvalid(errors: FieldErrors<TIn>) {
    const idx = steps.findIndex((s) => s.fields.some((f) => get(errors, f)));
    if (idx >= 0) setStep(idx);
    toast.error("Please fix the highlighted fields");
  }
  function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step < reviewIndex) {
      void goNext();
      return;
    }
    void form.handleSubmit(handleValid, handleInvalid)(e);
  }

  const reviewGroups = step === reviewIndex ? review(form.getValues()) : [];

  return (
    <div className="mx-auto w-full max-w-2xl rounded-2xl border bg-card p-6 shadow-sm">
      <ol className="flex items-start justify-between">
        {tabs.map((t, i) => {
          const Icon = t.icon;
          const active = i === step;
          const done = i < step;
          return (
            <Fragment key={t.title}>
              <li>
                <button
                  type="button"
                  disabled={i > step || submitting}
                  onClick={() => setStep(i)}
                  aria-current={active ? "step" : undefined}
                  className={cn(
                    "flex flex-col items-center gap-2 text-center transition-colors",
                    active
                      ? "text-foreground"
                      : done
                        ? "text-foreground/70 hover:text-foreground"
                        : "text-muted-foreground",
                  )}
                >
                  <Icon className="size-8 sm:size-10" strokeWidth={1.5} />
                  <span className="text-xs font-medium sm:text-sm">
                    {t.title}
                  </span>
                </button>
              </li>
              {i < tabs.length - 1 && (
                <ChevronRight className="mt-3 size-4 shrink-0 text-foreground sm:mt-4" />
              )}
            </Fragment>
          );
        })}
      </ol>

      <div className="my-6 border-t" />

      <div className="mb-5">
        <h2 className="text-base font-semibold">
          {current ? current.heading : "Review & Save"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {current ? current.description : "Confirm the details before saving."}
        </p>
      </div>

      <form onSubmit={handleFormSubmit} noValidate>
        <FieldGroup>
          {current?.content}

          {step === reviewIndex && (
            <div className="divide-y rounded-lg border">
              {reviewGroups.map((group) => (
                <div key={group.section} className="space-y-2 p-4">
                  <p className="text-sm font-semibold">{group.section}</p>
                  {group.rows.map(([label, value]) => (
                    <div
                      key={label}
                      className="flex items-start justify-between gap-4 text-sm"
                    >
                      <span className="text-muted-foreground">{label}</span>
                      <span className="text-right font-medium break-words">
                        {value}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </FieldGroup>

        <div className="mt-6 flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => setStep((s) => Math.max(s - 1, 0))}
            disabled={step === 0 || submitting}
          >
            <ArrowLeft />
            Previous
          </Button>

          {step < reviewIndex ? (
            <Button key="next" type="button" onClick={goNext}>
              Next
              <ArrowRight />
            </Button>
          ) : (
            <Button key="save" type="submit" disabled={submitting}>
              {submitting ? "Saving…" : submitLabel}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
