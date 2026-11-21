"use client";

import { useCallback, useState } from "react";
import { REPORT_CONFIG } from "@/features/reports/validators/report-form-schema";

export interface CompressedPhoto {
  file: File;
  preview: string;
  originalFile: File;
  compressedFile: File;
}

interface UseReportPhotosReturn {
  photos: CompressedPhoto[];
  addPhotos: (files: FileList | File[]) => Promise<void>;
  removePhoto: (index: number) => void;
  clearPhotos: () => void;
  isCompressing: boolean;
  error: string | null;
}

function compressImage(
  file: File,
  config: typeof REPORT_CONFIG.compression,
): Promise<File> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    if (!ctx) {
      reject(new Error("Canvas context not available"));
      return;
    }

    img.onload = () => {
      let { width, height } = img;
      const maxDim = config.maxDimension;

      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      canvas.width = width;
      canvas.height = height;

      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Compression failed"));
            return;
          }
          const compressedFile = new File(
            [blob],
            file.name.replace(/\.[^.]+$/, ".jpg"),
            {
              type: config.outputType,
              lastModified: Date.now(),
            },
          );
          resolve(compressedFile);
        },
        config.outputType,
        config.quality,
      );
    };

    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = URL.createObjectURL(file);
  });
}

function createPreview(file: File): string {
  return URL.createObjectURL(file);
}

export function useReportPhotos(): UseReportPhotosReturn {
  const [photos, setPhotos] = useState<CompressedPhoto[]>([]);
  const [isCompressing, setIsCompressing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addPhotos = useCallback(
    async (files: FileList | File[]) => {
      const fileArray = Array.from(files);
      const remainingSlots = REPORT_CONFIG.maxPhotos - photos.length;

      if (remainingSlots <= 0) {
        setError(`Maximum ${REPORT_CONFIG.maxPhotos} photos allowed`);
        return;
      }

      const filesToAdd = fileArray.slice(0, remainingSlots);
      setIsCompressing(true);
      setError(null);

      try {
        const newPhotos: CompressedPhoto[] = [];

        for (const file of filesToAdd) {
          if (!REPORT_CONFIG.allowedMimeTypes.includes(file.type as any)) {
            setError(
              `Invalid file type: ${file.name}. Only JPEG and PNG allowed.`,
            );
            continue;
          }

          if (file.size > REPORT_CONFIG.maxPhotoSizeBytes) {
            setError(
              `File too large: ${file.name}. Max size is ${REPORT_CONFIG.maxPhotoSizeMb}MB.`,
            );
            continue;
          }

          const preview = createPreview(file);
          const compressedFile = await compressImage(
            file,
            REPORT_CONFIG.compression,
          );

          newPhotos.push({
            file,
            preview,
            originalFile: file,
            compressedFile,
          });
        }

        setPhotos((prev) => [...prev, ...newPhotos]);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to process photos",
        );
      } finally {
        setIsCompressing(false);
      }
    },
    [photos.length],
  );

  const removePhoto = useCallback((index: number) => {
    setPhotos((prev) => {
      const photo = prev[index];
      if (photo) {
        URL.revokeObjectURL(photo.preview);
      }
      return prev.filter((_, i) => i !== index);
    });
  }, []);

  const clearPhotos = useCallback(() => {
    photos.forEach((photo) => URL.revokeObjectURL(photo.preview));
    setPhotos([]);
  }, [photos]);

  return {
    photos,
    addPhotos,
    removePhoto,
    clearPhotos,
    isCompressing,
    error,
  };
}
