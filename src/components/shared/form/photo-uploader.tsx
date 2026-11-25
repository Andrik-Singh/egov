"use client";
import { useEffect, useRef, useState, type DragEvent } from "react";
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import {
  CircleAlert,
  CircleX,
  FileText,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import {
  upload,
  ImageKitAbortError,
  ImageKitInvalidRequestError,
  ImageKitUploadNetworkError,
  ImageKitServerError,
} from "@imagekit/next";
import { cn } from "@/lib/utils";
import { Field, FieldDescription, FieldError } from "@/components/ui/field";

type Photo = { url: string; fileId: string; fileSize: number; name?: string };

type Item = {
  id: string;
  name: string;
  size: number;
  progress: number;
  error?: string;
};

const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)}MB`
    : `${Math.max(1, Math.round(bytes / 1024))}KB`;

function SectionTitle({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
      {icon}
      {children}
    </div>
  );
}

function ItemRow({ item, onRemove }: { item: Item; onRemove: () => void }) {
  const failed = !!item.error;

  return (
    <li className="rounded-xl bg-muted/60 p-3">
      <div className="flex items-start gap-3">
        <FileText className="mt-0.5 size-6 shrink-0" strokeWidth={1.5} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{item.name}</p>
          <p
            className={cn(
              "text-xs",
              failed ? "text-destructive" : "text-muted-foreground",
            )}
          >
            {formatSize(item.size)}
          </p>
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={failed ? "Dismiss" : "Cancel upload"}
          className="rounded-md p-1 text-foreground/80 hover:bg-background hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </div>

      {!failed && (
        <p className="mt-1 text-right text-xs text-muted-foreground">
          {item.progress}%
        </p>
      )}

      {failed && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-destructive">
          <CircleAlert className="size-3.5 shrink-0" />
          {item.error}
        </p>
      )}

      <div
        className={cn(
          "h-1.5 overflow-hidden rounded-full",
          failed ? "mt-1.5 bg-destructive/15" : "mt-1 bg-foreground/20",
        )}
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-200",
            failed ? "bg-destructive" : "bg-foreground",
          )}
          style={{ width: `${item.progress}%` }}
        />
      </div>
    </li>
  );
}

function PhotoUploader({
  value,
  onChange,
  max,
  maxBytes,
  onBusyChange,
}: {
  value: Photo[];
  onChange: (photos: Photo[]) => void;
  max: number;
  maxBytes: number;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const aborts = useRef(new Map<string, AbortController>());
  const valueRef = useRef(value);
  valueRef.current = value;

  const uploading = items.filter((i) => !i.error);
  const failed = items.filter((i) => i.error);
  const full = value.length + uploading.length >= max;
  const maxMb = maxBytes / 1024 / 1024;

  useEffect(() => {
    onBusyChange?.(uploading.length > 0);
  }, [uploading.length, onBusyChange]);
  function patch(id: string, changes: Partial<Item>) {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, ...changes } : i)),
    );
  }
  function dropItem(id: string) {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  async function startUpload(id: string, file: File) {
    console.log("Started Uploading");
    const ctrl = new AbortController();
    aborts.current.set(id, ctrl);

    try {
      const authResponse = await fetch("/api/upload-auth", {
        signal: ctrl.signal,
      });

      if (!authResponse.ok) {
        throw new Error("Unable to authenticate image upload.");
      }

      const auth = await authResponse.json();
      const result = await upload({
        ...auth,
        file,
        fileName: file.name,
        folder: "/photos",
        checks: `"file.size" < "${maxMb}mb" AND "file.mime" IN ["image/jpeg", "image/png", "image/webp"]`,
        onProgress: (event) => {
          if (event.total > 0) {
            patch(id, {
              progress: Math.round((event.loaded / event.total) * 100),
            });
          }
        },
        abortSignal: ctrl.signal,
      });
      if (!result.url || !result.fileId || result.size == null) {
        throw new Error("ImageKit returned incomplete upload information.");
      }
      const photo: Photo = {
        url: result.url,
        fileId: result.fileId,
        fileSize: result.size,
        name: result.name,
      };

      const next = [...valueRef.current, photo];

      valueRef.current = next;
      onChange(next);
      dropItem(id);
    } catch (error) {
      if (ctrl.signal.aborted) return;

      let message = "Something went wrong while uploading.";

      if (error instanceof ImageKitAbortError) {
        message = "Upload cancelled.";
      } else if (error instanceof ImageKitInvalidRequestError) {
        message = error.message || "Invalid upload request.";
      } else if (error instanceof ImageKitUploadNetworkError) {
        message = "Network error. Check your connection and try again.";
      } else if (error instanceof ImageKitServerError) {
        message = "ImageKit server error. Please try again later.";
      } else if (error instanceof Error) {
        message = error.message;
      }

      patch(id, {
        error: message,
        progress: 100,
      });
    } finally {
      aborts.current.delete(id);
    }
  }

  function handleFiles(files: File[]) {
    let slots = max - valueRef.current.length - uploading.length;
    const created: Item[] = [];
    const toUpload: { id: string; file: File }[] = [];

    for (const file of files) {
      const base = {
        id: crypto.randomUUID(),
        name: file.name,
        size: file.size,
      };

      if (!file.type.startsWith("image/")) {
        created.push({
          ...base,
          progress: 100,
          error: "Only image files are allowed.",
        });
      } else if (file.size > maxBytes) {
        created.push({
          ...base,
          progress: 100,
          error: `The file exceeds the ${maxMb} MB size limit.`,
        });
      } else if (slots <= 0) {
        created.push({
          ...base,
          progress: 100,
          error: `You can add up to ${max} photos.`,
        });
      } else {
        slots--;
        created.push({ ...base, progress: 0 });
        toUpload.push({ id: base.id, file });
      }
    }

    setItems((prev) => [...prev, ...created]);
    toUpload.forEach(({ id, file }) => startUpload(id, file));
  }

  function cancelOrDismiss(id: string) {
    aborts.current.get(id)?.abort();
    dropItem(id);
  }

  function onDrop(e: DragEvent<HTMLButtonElement>) {
    e.preventDefault();
    setDragging(false);
    if (!full) handleFiles(Array.from(e.dataTransfer.files));
  }
  useEffect(() => {
    return () => {
      aborts.current.forEach((controller) => {
        controller.abort();
      });

      aborts.current.clear();
    };
  }, []);
  return (
    <div className="space-y-5">
      <button
        type="button"
        disabled={full}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          if (!full) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "flex w-full flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center transition-colors",
          "hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          dragging && "border-primary bg-muted/60",
          full && "cursor-not-allowed opacity-60 hover:bg-transparent",
        )}
      >
        <Upload className="size-7" strokeWidth={1.5} />
        <span className="text-sm font-semibold">
          {full
            ? "Photo limit reached"
            : "Drag & Drop or Choose file to upload"}
        </span>
        <span className="text-xs text-muted-foreground">
          Max {max} files · Up to {maxMb}MB
        </span>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          handleFiles(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />

      {/* Uploaded photos */}
      {value.length > 0 && (
        <div className="space-y-3">
          <SectionTitle icon={null}>Uploaded ({value.length})</SectionTitle>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {value.map((p, i) => (
              <li key={p.fileId} className="relative aspect-square">
                <img
                  src={`${p.url}?tr=w-300,h-300`}
                  alt=""
                  className="size-full rounded-lg border object-cover"
                />
                <button
                  type="button"
                  aria-label="Remove photo"
                  onClick={() => {
                    const next = value.filter((_, j) => j !== i);
                    valueRef.current = next;
                    onChange(next);
                  }}
                  className="absolute -right-1.5 -top-1.5 rounded-full bg-destructive p-1 text-white shadow"
                >
                  <X className="size-3" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Uploading */}
      {uploading.length > 0 && (
        <div className="space-y-3">
          <SectionTitle icon={<Loader2 className="size-4 animate-spin" />}>
            Uploading
          </SectionTitle>
          <ul className="space-y-3">
            {uploading.map((item) => (
              <ItemRow
                key={item.id}
                item={item}
                onRemove={() => cancelOrDismiss(item.id)}
              />
            ))}
          </ul>
        </div>
      )}

      {failed.length > 0 && (
        <>
          {uploading.length > 0 && <div className="border-t" />}
          <div className="space-y-3">
            <SectionTitle icon={<CircleX className="size-4" />}>
              Failed
            </SectionTitle>
            <ul className="space-y-3">
              {failed.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  onRemove={() => cancelOrDismiss(item.id)}
                />
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}

export function PhotosField<T extends FieldValues>({
  control,
  name,
  max = 6,
  maxBytes = 5 * 1024 * 1024,
  description,
  onBusyChange,
}: {
  control: Control<T, any, any>;
  name: FieldPath<T>;
  label?: string;
  max?: number;
  maxBytes?: number;
  description?: string;
  onBusyChange?: (busy: boolean) => void;
}) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <PhotoUploader
            value={(field.value as Photo[] | undefined) ?? []}
            onChange={field.onChange}
            max={max}
            maxBytes={maxBytes}
            onBusyChange={onBusyChange}
          />
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}
