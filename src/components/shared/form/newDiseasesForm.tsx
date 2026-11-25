"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Bug, FileText, Images, Microscope } from "lucide-react";
import { diseaseCreateSchema } from "@/server/validators/post/references";
import {
  ValueOption,
  SelectField,
  TextareaField,
  SwitchField,
  orDash,
  labelOfValue,
  TextField,
} from "./form-helper-components";
import { FormStep, MultiStepForm } from "./multi-step-helper";
import { PhotosField } from "./photo-uploader";

type In = z.input<typeof diseaseCreateSchema>;
type Out = z.output<typeof diseaseCreateSchema>;

const PATHOGEN_OPTIONS: ValueOption[] = [
  { value: "fungus", label: "Fungus" },
  { value: "bacterium", label: "Bacterium" },
  { value: "virus", label: "Virus" },
  { value: "nematode", label: "Nematode" },
  { value: "other", label: "Other" },
  { value: "unknown", label: "Unknown" },
];

export default function DiseaseForm() {
  const form = useForm<In, unknown, Out>({
    resolver: zodResolver(diseaseCreateSchema),
    defaultValues: {
      nameEn: "",
      nameNe: "",
      pathogenName: "",
      pathogenType: "unknown",
      symptoms: "",
      treatment: "",
      isActive: true,
      photos: [],
    },
  });
  const c = form.control;
  const formSubmit = async (values: Out) => {
    try {
      const res = await fetch("/api/reference/disease", {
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
      heading: "Disease Names",
      description: "What is this disease called?",
      icon: Bug,
      fields: ["nameEn", "nameNe"],
      content: (
        <>
          <TextField
            control={c}
            name="nameEn"
            label="Name (English)"
            placeholder="Rice blast"
          />
          <TextField
            control={c}
            name="nameNe"
            label="Name (Nepali, optional)"
          />
        </>
      ),
    },
    {
      title: "Pathogen",
      heading: "Pathogen",
      description: "What causes the disease?",
      icon: Microscope,
      fields: ["pathogenName", "pathogenType"],
      content: (
        <>
          <TextField
            control={c}
            name="pathogenName"
            label="Pathogen name (optional)"
            placeholder="Magnaporthe oryzae"
          />
          <SelectField
            control={c}
            name="pathogenType"
            label="Pathogen type"
            options={PATHOGEN_OPTIONS}
          />
        </>
      ),
    },
    {
      title: "Details",
      heading: "Symptoms & Treatment",
      description: "Help officers and farmers recognise and manage it.",
      icon: FileText,
      fields: ["symptoms", "treatment", "isActive"],
      content: (
        <>
          <TextareaField
            control={c}
            name="symptoms"
            label="Symptoms (optional)"
            rows={5}
          />
          <TextareaField
            control={c}
            name="treatment"
            label="Treatment (optional)"
            rows={5}
          />
          <SwitchField
            control={c}
            name="isActive"
            label="Active"
            description="Inactive diseases can't be chosen in reports."
          />
        </>
      ),
    },
    {
      title: "Photos",
      heading: "Photos",
      description: "Add pictures of the symptoms.",
      icon: Images,
      fields: ["photos"],
      content: <PhotosField control={c} name="photos" label="Disease photos" />,
    },
  ];

  return (
    <MultiStepForm
      form={form}
      steps={steps}
      successMessage="Disease created"
      redirectTo="/admin/diseases"
      submitLabel="Save disease"
      onSubmit={(values) => formSubmit(values)}
      review={(v) => [
        {
          section: "Names",
          rows: [
            ["English", orDash(v.nameEn)],
            ["Nepali", orDash(v.nameNe)],
          ],
        },
        {
          section: "Pathogen",
          rows: [
            ["Name", orDash(v.pathogenName)],
            ["Type", labelOfValue(PATHOGEN_OPTIONS, v.pathogenType)],
          ],
        },
        {
          section: "Details",
          rows: [
            ["Symptoms", orDash(v.symptoms)],
            ["Treatment", orDash(v.treatment)],
            ["Status", v.isActive ? "Active" : "Inactive"],
          ],
        },
        {
          section: "Photos",
          rows: [["Uploaded", String(v.photos?.length ?? 0)]],
        },
      ]}
    />
  );
}
