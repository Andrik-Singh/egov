"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Images, Settings2, Sprout } from "lucide-react";
import { FormStep, MultiStepForm } from "./multi-step-helper";
import {
  orDash,
  PhotosField,
  SwitchField,
  TextField,
} from "./form-helper-components";
import { cropCreateSchema } from "@/server/validators/post/references";
import { toast } from "sonner";

type In = z.input<typeof cropCreateSchema>;
type Out = z.output<typeof cropCreateSchema>;

export default function CropForm() {
  const form = useForm<In, unknown, Out>({
    resolver: zodResolver(cropCreateSchema),
    defaultValues: {
      nameEn: "",
      nameNe: "",
      scientificName: "",
      category: "",
      season: "",
      isActive: true,
      photos: [],
    },
  });
  const c = form.control;
  const formSubmit = async (values: Out) => {
    try {
      const res = await fetch("/api/reference/crops", {
        method: "POST",
        body: JSON.stringify(values),
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        console.error(data?.error ?? "Request failed");
        return;
      }
    } catch (e) {
      console.error(e);
    }
  };
  const steps: FormStep<In>[] = [
    {
      title: "Basic",
      heading: "Crop Names",
      description: "Common and scientific names.",
      icon: Sprout,
      fields: ["nameEn", "nameNe", "scientificName"],
      content: (
        <>
          <TextField
            control={c}
            name="nameEn"
            label="Name (English)"
            placeholder="Rice"
          />
          <TextField
            control={c}
            name="nameNe"
            label="Name (Nepali, optional)"
            placeholder="धान"
          />
          <TextField
            control={c}
            name="scientificName"
            label="Scientific name (optional)"
            placeholder="Oryza sativa"
          />
        </>
      ),
    },
    {
      title: "Details",
      heading: "Crop Details",
      description: "Category, growing season and visibility.",
      icon: Settings2,
      fields: ["category", "season", "isActive"],
      content: (
        <>
          <TextField
            control={c}
            name="category"
            label="Category (optional)"
            placeholder="Cereal"
          />
          <TextField
            control={c}
            name="season"
            label="Season (optional)"
            placeholder="Monsoon"
          />
          <SwitchField
            control={c}
            name="isActive"
            label="Active"
            description="Inactive crops can't be chosen in reports."
          />
        </>
      ),
    },
    {
      title: "Photos",
      heading: "Photos",
      description: "Add pictures that help identify this crop.",
      icon: Images,
      fields: ["photos"],
      content: <PhotosField control={c} name="photos" label="Crop photos" />,
    },
  ];

  return (
    <MultiStepForm
      form={form}
      steps={steps}
      successMessage="Crop created"
      redirectTo="/reference/crops"
      submitLabel="Save crop"
      onSubmit={(values) => formSubmit(values)}
      review={(v) => [
        {
          section: "Names",
          rows: [
            ["English", orDash(v.nameEn)],
            ["Nepali", orDash(v.nameNe)],
            ["Scientific", orDash(v.scientificName)],
          ],
        },
        {
          section: "Details",
          rows: [
            ["Category", orDash(v.category)],
            ["Season", orDash(v.season)],
            ["Status", v.isActive ? "Active" : "Inactive"],
          ],
        },
        {
          section: "Photos",
          rows: [["Uploaded", String(v.photos?.length ?? 0)]],
          photos: v.photos
            ? v.photos.map((p) => ({
                src: p.url,
                alt: p.fileName ?? "No name",
              }))
            : [],
        },
      ]}
    />
  );
}
