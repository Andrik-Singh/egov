"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Building2, Languages } from "lucide-react";
import {
  IdOption,
  labelOfId,
  labelOfValue,
  orDash,
  SelectField,
  TextField,
  toOptions,
  ValueOption,
} from "./form-helper-components";
import { municipalityCreateSchema } from "@/server/validators/post/references";
import { FormStep, MultiStepForm } from "./multi-step-helper";

type In = z.input<typeof municipalityCreateSchema>;
type Out = z.output<typeof municipalityCreateSchema>;

const TYPE_OPTIONS: ValueOption[] = [
  { value: "metropolitan", label: "Metropolitan City" },
  { value: "sub_metropolitan", label: "Sub-Metropolitan City" },
  { value: "municipality", label: "Municipality" },
  { value: "rural_municipality", label: "Rural Municipality" },
];

export default function MunicipalityForm({
  districts,
}: {
  districts: IdOption[];
}) {
  const form = useForm<In, unknown, Out>({
    resolver: zodResolver(municipalityCreateSchema),
    defaultValues: { nameEn: "", nameNe: "" },
  });
  const c = form.control;
  const formSubmit = async (values: Out) => {
    try {
      const res = await fetch("/api/reference/muncipalities", {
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
      title: "Location",
      heading: "District & Type",
      description: "Choose the district and what kind of municipality this is.",
      icon: Building2,
      fields: ["districtId", "type"],
      content: (
        <>
          <SelectField
            control={c}
            name="districtId"
            label="District"
            numeric
            options={toOptions(districts)}
            placeholder="Select district"
          />
          <SelectField
            control={c}
            name="type"
            label="Type"
            options={TYPE_OPTIONS}
            placeholder="Select type"
          />
        </>
      ),
    },
    {
      title: "Names",
      heading: "Municipality Names",
      description: "Enter the name in English and Nepali.",
      icon: Languages,
      fields: ["nameEn", "nameNe"],
      content: (
        <>
          <TextField control={c} name="nameEn" label="Name (English)" />
          <TextField
            control={c}
            name="nameNe"
            label="Name (Nepali, optional)"
          />
        </>
      ),
    },
  ];

  return (
    <MultiStepForm
      form={form}
      steps={steps}
      successMessage="Municipality created"
      redirectTo="/admin/municipalities"
      submitLabel="Save municipality"
      onSubmit={(values) => formSubmit(values)}
      review={(v) => [
        {
          section: "Location",
          rows: [
            ["District", labelOfId(districts, v.districtId)],
            ["Type", labelOfValue(TYPE_OPTIONS, v.type)],
          ],
        },
        {
          section: "Names",
          rows: [
            ["English", orDash(v.nameEn)],
            ["Nepali", orDash(v.nameNe)],
          ],
        },
      ]}
    />
  );
}
