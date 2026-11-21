"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FormField } from "@/components/shared/form-field";
import { PhotoUpload } from "./photo-upload";
import { FarmerPicker } from "./farmer-picker";
import { LocationFields } from "./location-fields";
import { useTranslations } from "@/components/providers/translation-provider";
import { useCrops } from "@/hooks/use-crops";
import { useDistricts } from "@/hooks/use-districts";
import { useMunicipalities } from "@/hooks/use-municipalities";
import {
  reportFormSchema,
  type ReportFormData,
} from "@/features/reports/validators/report-form-schema";
import { toast } from "sonner";

export function ReportForm() {
  const { t } = useTranslations();
  const router = useRouter();
  const { options: cropOptions, isLoading: cropsLoading } = useCrops();
  const { options: districtOptions, isLoading: districtsLoading } =
    useDistricts();
  const { options: municipalityOptions, isLoading: municipalitiesLoading } =
    useMunicipalities(
      // We'll get districtId from watch
      0,
    );

  const form = useForm<ReportFormData>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: {
      severity: "unknown",
      channel: "web",
      observedOn: new Date(),
    },
  });

  const watchedDistrictId = form.watch("districtId");
  const watchedChannel = form.watch("channel");
  const isOfficeAssisted = watchedChannel === "office_assisted";

  // Re-fetch municipalities when district changes
  const { options: muniOptions, isLoading: muniLoading } = useMunicipalities(
    watchedDistrictId || 0,
  );

  const onSubmit = async (data: ReportFormData) => {
    try {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          if (key === "observedOn" && value instanceof Date) {
            formData.append(key, value.toISOString());
          } else if (typeof value === "number") {
            formData.append(key, value.toString());
          } else {
            formData.append(key, value as string);
          }
        }
      });

      const response = await fetch("/api/reports", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        const errorMsg = result.error?.message || t("common.error");
        throw new Error(errorMsg);
      }

      toast.success(
        t("reports.submittedSuccess") || "Report submitted successfully",
      );
      router.push(`/my/reports/${result.data.reportId}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("common.error"));
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <FormField
          label={t("reports.crop") + " *"}
          error={form.formState.errors.cropId?.message}
          required
        >
          <Select
            onValueChange={(value) => form.setValue("cropId", Number(value))}
            defaultValue={form.watch("cropId")?.toString() || ""}
            disabled={cropsLoading}
          >
            <SelectTrigger>
              <SelectValue placeholder={t("common.select")} />
            </SelectTrigger>
            <SelectContent>
              {cropOptions.map((crop) => (
                <SelectItem key={crop.value} value={crop.value.toString()}>
                  {crop.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>

        <FormField
          label={t("reports.severity")}
          error={form.formState.errors.severity?.message}
        >
          <Select
            onValueChange={(value: "low" | "moderate" | "high" | "unknown") =>
              form.setValue("severity", value)
            }
            defaultValue={form.watch("severity") || "unknown"}
          >
            <SelectTrigger>
              <SelectValue placeholder={t("common.select")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">
                {t("reports.severity.low") || "Low"}
              </SelectItem>
              <SelectItem value="moderate">
                {t("reports.severity.moderate") || "Moderate"}
              </SelectItem>
              <SelectItem value="high">
                {t("reports.severity.high") || "High"}
              </SelectItem>
              <SelectItem value="unknown">
                {t("reports.severity.unknown") || "Unknown"}
              </SelectItem>
            </SelectContent>
          </Select>
        </FormField>
      </div>

      <FormField
        label={t("reports.symptoms") + " *"}
        error={form.formState.errors.symptomsText?.message}
        required
      >
        <Textarea
          {...form.register("symptomsText")}
          rows={4}
          placeholder={
            t("reports.symptomsPlaceholder") ||
            "Describe the symptoms observed..."
          }
          className="min-h-[100px]"
        />
      </FormField>

      <FormField
        label={t("reports.observedOn") + " *"}
        error={form.formState.errors.observedOn?.message}
        required
      >
        <Input
          type="date"
          {...form.register("observedOn", { valueAsDate: true })}
          max={new Date().toISOString().split("T")[0]}
        />
      </FormField>

      <LocationFields form={form} />

      {isOfficeAssisted && <FarmerPicker form={form} />}

      <PhotoUpload form={form} />

      <div className="flex gap-4 pt-4 border-t">
        <Button
          type="submit"
          className="flex-1"
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting
            ? t("common.submitting")
            : t("reports.submit")}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          {t("common.cancel")}
        </Button>
      </div>
    </form>
  );
}
