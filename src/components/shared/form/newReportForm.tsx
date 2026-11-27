"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Bug, ClipboardList, Images, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";
import { IdOption, labelOfId, labelOfValue, orDash, PhotosField, SelectField, TextareaField, TextField, toOptions, ValueOption } from "./form-helper-components";
import { severitySchema, submitReportFormSchema } from "@/server/validators/report-form-schema";
import { FormStep, MultiStepForm, ReviewGroup } from "./multi-step-helper";
import { z } from "zod";
import { abort } from "node:process";
type In = z.input<typeof submitReportFormSchema>;
type Out = z.output<typeof submitReportFormSchema>;

export type MunicipalityOption = IdOption & { districtId: number };

type Props = {
  crops: IdOption[];
  diseases: IdOption[];
  districts: IdOption[];
  municipalities: MunicipalityOption[];
};

const NONE = "none";
const MAX_PHOTOS = 6;

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const severityOptions: ValueOption[] = severitySchema.options.map((v) => ({
  value: v,
  label: capitalize(v),
}));

const today = () => new Intl.DateTimeFormat("en-CA").format(new Date());

export function ReportForm({
  crops,
  diseases,
  districts,
  municipalities,
}: Props) {
  const [uploading, setUploading] = useState(false);
  const abortControllerRef=useRef<AbortController | null>(null)
  const form = useForm<In, unknown, Out>({
    resolver: zodResolver(submitReportFormSchema),
    defaultValues: {
      symptomsText: "",
      severity: "unknown",
      observedOn: today(),
      photos: [],
    },
  });
  const { control } = form;

  const districtId = form.watch("districtId");
  const municipalityOptions = toOptions(
    municipalities.filter((m) => m.districtId === districtId),
  );

  function useMyLocation() {
    if (!navigator.geolocation) {
      toast.error("Location isn't supported on this device");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        form.setValue("latitude", Number(coords.latitude.toFixed(6)), {
          shouldValidate: true,
        });
        form.setValue("longitude", Number(coords.longitude.toFixed(6)), {
          shouldValidate: true,
        });
      },
      () => toast.error("Couldn't get your location. Enter it manually."),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  const steps: FormStep<In>[] = [
    {
      title: "Crop",
      heading: "Crop and disease",
      description: "Tell us what you saw and when.",
      icon: Bug,
      fields: ["cropId", "suspectedDiseaseId", "severity", "observedOn"],
      content: (
        <>
          <SelectField
            control={control}
            name="cropId"
            label="Crop"
            options={toOptions(crops)}
            placeholder="Select a crop"
            numeric
          />
          <SelectField
            control={control}
            name="suspectedDiseaseId"
            label="Suspected disease (optional)"
            description="Skip this if you're not sure."
            options={[
              { value: NONE, label: "Not sure" },
              ...toOptions(diseases),
            ]}
            placeholder="Select a disease"
            numeric
            onChange={(v) => {
              if (v === NONE) {
                form.setValue("suspectedDiseaseId", undefined, {
                  shouldValidate: true,
                });
              }
            }}
          />
          <SelectField
            control={control}
            name="severity"
            label="Severity"
            options={severityOptions}
          />
          <TextField
            control={control}
            name="observedOn"
            label="Date observed"
            type="date"
          />
        </>
      ),
    },
    {
      title: "Symptoms",
      heading: "Symptoms",
      description: "Describe what the plant looks like.",
      icon: ClipboardList,
      fields: ["symptomsText"],
      content: (
        <TextareaField
          control={control}
          name="symptomsText"
          label="What are you seeing?"
          description="Mention affected parts, colour changes, spots, wilting, and how much of the field is affected."
          placeholder="Yellow spots on lower leaves, spreading upward over the last week…"
          rows={6}
        />
      ),
    },
    {
      title: "Location",
      heading: "Location",
      description: "Where is the affected field?",
      icon: MapPin,
      fields: ["districtId", "municipalityId", "wardNo", "latitude", "longitude"],
      content: (
        <>
          <SelectField
            control={control}
            name="districtId"
            label="District"
            options={toOptions(districts)}
            placeholder="Select a district"
            numeric
            onChange={() =>
              form.setValue("municipalityId", undefined, {
                shouldValidate: false,
              })
            }
          />
          <SelectField
            control={control}
            name="municipalityId"
            label="Municipality (optional)"
            options={[
              { value: NONE, label: "Not listed" },
              ...municipalityOptions,
            ]}
            placeholder={
              districtId ? "Select a municipality" : "Select a district first"
            }
            numeric
            disabled={!districtId}
            onChange={(v) => {
              if (v === NONE) {
                form.setValue("municipalityId", undefined, {
                  shouldValidate: true,
                });
              }
            }}
          />
          <TextField
            control={control}
            name="wardNo"
            label="Ward number (optional)"
            type="number"
          />
          <div className="grid grid-cols-2 gap-4">
            <TextField
              control={control}
              name="latitude"
              label="Latitude (optional)"
              type="number"
              placeholder="27.7172"
            />
            <TextField
              control={control}
              name="longitude"
              label="Longitude (optional)"
              type="number"
              placeholder="85.3240"
            />
          </div>
          <div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={useMyLocation}
            >
              <MapPin />
              Use my location
            </Button>
          </div>
        </>
      ),
    },
    {
      title: "Photos",
      heading: "Photos",
      description: `Add up to ${MAX_PHOTOS} clear photos of the affected plants.`,
      icon: Images,
      fields: ["photos"],
      content: (
        <PhotosField
          control={control}
          name="photos"
          max={MAX_PHOTOS}
          onBusyChange={setUploading}
        />
      ),
    },
  ];

  function review(values: In): ReviewGroup[] {
    const num = (v: unknown) => (typeof v === "number" ? v : undefined);
    const lat = num(values.latitude);
    const lng = num(values.longitude);

    return [
      {
        section: "Crop and disease",
        rows: [
          ["Crop", labelOfId(crops, values.cropId)],
          [
            "Suspected disease",
            labelOfId(diseases, num(values.suspectedDiseaseId)),
          ],
          ["Severity", labelOfValue(severityOptions, values.severity)],
          ["Date observed", orDash(values.observedOn)],
        ],
      },
      {
        section: "Symptoms",
        rows: [["Description", orDash(values.symptomsText)]],
      },
      {
        section: "Location",
        rows: [
          ["District", labelOfId(districts, values.districtId)],
          [
            "Municipality",
            labelOfId(municipalities, num(values.municipalityId)),
          ],
          ["Ward", orDash(num(values.wardNo))],
          [
            "Coordinates",
            lat !== undefined && lng !== undefined ? `${lat}, ${lng}` : "—",
          ],
        ],
      },
      {
        section: "Photos",
        rows: [["Attached", String(values.photos?.length ?? 0)]],
        photos: (values.photos ?? []).map((p) => ({
          src: `${p.url}?tr=w-200,h-200`,
        })),
      },
    ];
  }

  const onSubmit = async (values: Out) => {
    if (abortControllerRef.current) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const timeout = setTimeout(() => controller.abort(), 10_000);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
        signal: controller.signal,
      });

      const json = await res.json().catch(() => null);

      if (!res.ok || !json || "error" in json) {
        const err = json?.error;
        if (err?.fields) {
          for (const [field, messages] of Object.entries(err.fields)) {
            form.setError(field as keyof Out, {
              message: (messages as string[])[0],
            });
          }
        }

        toast.error(err?.message ?? "Failed to submit report");
        return;
      }

      toast.success("Report generated successfully");
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        toast.error("Request timed out. Please try again.");
      } else {
        toast.error("Network error. Please try again.");
      }
      console.error(e);
    } finally {
      clearTimeout(timeout);
      abortControllerRef.current = null;
    }
  };
  return (
    <MultiStepForm
      form={form}
      steps={steps}
      review={review}
      onSubmit={onSubmit}
      successMessage="Report submitted"
      redirectTo="/reports"
      submitLabel="Submit report"
    />
  );
}
