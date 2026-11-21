"use client";

import { useState, useCallback } from "react";
import { useFieldArray, Controller } from "react-hook-form";
import { Plus, X, Image, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useReportPhotos,
  CompressedPhoto,
} from "@/features/reports/hooks/use-report-photos";
import { useTranslations } from "@/components/providers/translation-provider";
import { REPORT_CONFIG } from "@/features/reports/validators/report-form-schema";
import { FormField } from "@/components/shared/form-field";

interface PhotoUploadProps {
  form: any;
}

interface PhotoField {
  caption?: string;
}

export function PhotoUpload({ form }: PhotoUploadProps) {
  const { t } = useTranslations();
  const { photos, addPhotos, removePhoto, isCompressing, error, clearPhotos } =
    useReportPhotos();
  const [isDragActive, setIsDragActive] = useState(false);
  const [showCaption, setShowCaption] = useState<number | null>(null);

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "photos",
  });

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragActive(false);
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        addPhotos(e.dataTransfer.files);
      }
    },
    [addPhotos],
  );

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addPhotos(e.target.files);
      e.target.value = "";
    }
  };

  const handleRemovePhoto = (index: number) => {
    removePhoto(index);
    remove(index);
  };

  const handleCaptionChange = (index: number, caption: string) => {
    form.setValue(`photos.${index}.caption`, caption);
  };

  return (
    <FormField label={t("reports.photos")} error={error || undefined}>
      <div className="space-y-4">
        <div
          className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
            isDragActive
              ? "border-primary bg-primary/5"
              : "border-border hover:border-primary/50"
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <input
            type="file"
            id="photo-upload"
            accept="image/jpeg,image/png"
            multiple
            onChange={handleFileSelect}
            className="hidden"
            disabled={photos.length >= REPORT_CONFIG.maxPhotos || isCompressing}
          />
          <label htmlFor="photo-upload" className="cursor-pointer">
            <div className="flex flex-col items-center gap-3">
              <Image
                className="h-12 w-12 text-muted-foreground"
                strokeWidth={1.5}
              />
              <p className="text-sm text-muted-foreground">
                {photos.length >= REPORT_CONFIG.maxPhotos
                  ? t("reports.maxPhotosReached") ||
                    `Maximum ${REPORT_CONFIG.maxPhotos} photos reached`
                  : t("reports.dragDropPhotos") ||
                    "Drag & drop photos here, or click to select"}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("reports.photoLimits") ||
                  `JPEG/PNG, max ${REPORT_CONFIG.maxPhotoSizeMb}MB each`}
              </p>
              {photos.length < REPORT_CONFIG.maxPhotos && !isCompressing && (
                <Button type="button" variant="outline" size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  {t("reports.selectPhotos") || "Select Photos"}
                </Button>
              )}
            </div>
          </label>
        </div>

        {isCompressing && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{t("reports.compressing") || "Compressing photos..."}</span>
          </div>
        )}

        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        {photos.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo, index) => (
              <div
                key={index}
                className="relative group border rounded-lg overflow-hidden bg-muted/50"
              >
                <img
                  src={photo.preview}
                  alt={t("reports.photoPreview") || "Photo preview"}
                  className="aspect-square w-full object-cover"
                />
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:bg-destructive/20"
                    onClick={() => handleRemovePhoto(index)}
                    aria-label={t("reports.removePhoto") || "Remove photo"}
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>
                <div className="p-2 space-y-2">
                  <Input
                    type="text"
                    placeholder={t("reports.caption") || "Caption (optional)"}
                    value={(fields[index] as PhotoField)?.caption || ""}
                    onChange={(e) => handleCaptionChange(index, e.target.value)}
                    className="text-xs"
                  />
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      {Math.round(photo.compressedFile.size / 1024)} KB
                    </span>
                    <span>{photo.compressedFile.name}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-muted-foreground text-center">
          {photos.length} / {REPORT_CONFIG.maxPhotos}{" "}
          {t("reports.photosAdded") || "photos added"}
        </p>
      </div>
    </FormField>
  );
}
