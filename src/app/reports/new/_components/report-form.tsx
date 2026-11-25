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
} from "@/server/validators/report-form-schema";
import { toast } from "sonner";
import { useReportPhotos, CompressedPhoto } from "@/features/reports/hooks/use-report-photos";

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

  // Use the photo upload hook to manage compressed photos
  const { photos, isCompressing, error: photoError, clearPhotos } =
    useReportPhotos();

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

  const uploadPhotos = async (reportId: number, reportCode: string) => {
    if (photos.length === 0) return;

    for (let i = 0; i < photos.length; i++) {
      const photo = photos[i];
      const fileToUpload = photo.compressedFile;

      // Get upload auth params for this photo
      const authResponse = await fetch(
        `/api/reports/${reportId}/photos/upload-url`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mimeType: fileToUpload.type,
            fileSize: fileToUpload.size,
            originalName: fileToUpload.name,
          }),
        }
      );

      if (!authResponse.ok) {
        const error = await authResponse.json();
        throw new Error(
          error.error?.message || "Failed to get upload authorization"
        );
      }

      const authData = await authResponse.json();
      const { token, expire, signature, publicKey, storageKey } = authData.data;

      // Upload to ImageKit
      const formData = new FormData();
      formData.append("file", fileToUpload);
      formData.append("fileName", fileToUpload.name);
      formData.append("token", token);
      formData.append("expire", expire.toString());
      formData.append("signature", signature);
      formData.append("publicKey", publicKey);
      formData.append("folder", `/reports/${reportCode}`);

      const uploadResponse = await fetch(
        "https://upload.imagekit.io/api/v1/files/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      if (!uploadResponse.ok) {
        throw new Error("Failed to upload photo to ImageKit");
      }

      const uploadResult = await uploadResponse.json();

      // Save photo metadata
      const saveResponse = await fetch(`/api/reports/${reportId}/photos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storageKey: uploadResult.filePath, // ImageKit returns filePath as storage key
          mimeType: fileToUpload.type,
          fileSizeKb: Math.round(fileToUpload.size / 1024),
          caption: "", // Could add caption support later
        }),
      });

      if (!saveResponse.ok) {
        const error = await saveResponse.json();
        throw new Error(error.error?.message || "Failed to save photo metadata");
      }
    }
  };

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

      // Upload photos after report is created
      if (photos.length > 0) {
        toast.loading(t("reports.uploadingPhotos") || "Uploading photos...", {
          id: "photo-upload",
        });
        try {
          await uploadPhotos(result.data.reportId, result.data.reportCode);
          toast.success(
            t("reports.photosUploaded") || "Photos uploaded successfully",
            { id: "photo-upload" }
          );
        } catch (photoError) {
          toast.error(
            photoError instanceof Error
              ? photoError.message
              : t("reports.photoUploadFailed") || "Photo upload failed",
            { id: "photo-upload" }
          );
        }
      }

      toast.success(
        t("reports.submittedSuccess") || "Report submitted successfully"
      );
      clearPhotos();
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

      {photoError && (
        <p className="text-sm text-destructive" role="alert">
          {photoError}
        </p>
      )}
      {isCompressing && (
        <p className="text-sm text-muted-foreground">
          {t("reports.compressing") || "Compressing photos..."}
        </p>
      )}

      <div className="flex gap-4 pt-4 border-t">
        <Button
          type="submit"
          className="flex-1"
          disabled={form.formState.isSubmitting || isCompressing}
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
