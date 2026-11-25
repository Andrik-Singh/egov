"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building2, MapPin, Phone } from "lucide-react";
import {
  IdOption,
  labelOfId,
  labelOfValue,
  orDash,
  PhoneField,
  SelectField,
  SwitchField,
  TextareaField,
  TextField,
  toOptions,
  ValueOption,
} from "./form-helper-components";
import { FormStep, MultiStepForm } from "./multi-step-helper";
import { officeBase } from "@/server/validators/post/references";
import { toE164 } from "@/lib/utils";
import { localPhoneFormSchema } from "@/server/validators";

const officeFormSchema = officeBase
  .extend({
    phone: localPhoneFormSchema,
    whatsappNo: localPhoneFormSchema,
    email: z
      .string()
      .trim()
      .email("Invalid email")
      .max(150)
      .optional()
      .or(z.literal("")),
  })
  .refine((o) => o.level !== "municipal" || o.municipalityId !== undefined, {
    message: "Municipal-level offices must have a municipality",
    path: ["municipalityId"],
  });

type In = z.input<typeof officeFormSchema>;
type Out = z.output<typeof officeFormSchema>;

const LEVEL_OPTIONS: ValueOption[] = [
  { value: "npprc", label: "NPPRC" },
  { value: "district", label: "District" },
  { value: "municipal", label: "Municipal" },
  { value: "sub_office", label: "Sub-office" },
  { value: "other", label: "Other" },
];

type MunicipalityOption = IdOption & { districtId: number };

export default function OfficeForm({
  districts,
  municipalities,
}: {
  districts: IdOption[];
  municipalities: MunicipalityOption[];
}) {
  const form = useForm<In, unknown, Out>({
    resolver: zodResolver(officeFormSchema),
    defaultValues: {
      name: "",
      phone: "",
      whatsappNo: "",
      email: "",
      address: "",
      isActive: true,
    },
  });
  const c = form.control;

  const districtId = form.watch("districtId");
  const level = form.watch("level");
  const muniOptions = municipalities.filter((m) => m.districtId === districtId);
  const formSubmit = async (values: Out) => {
    try {
      const res = await fetch("/api/reference/offices", {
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
      heading: "Office Details",
      description: "Name, level and whether the office is active.",
      icon: Building2,
      fields: ["name", "level", "isActive"],
      content: (
        <>
          <TextField
            control={c}
            name="name"
            label="Office name"
            placeholder="District Agriculture Office"
          />
          <SelectField
            control={c}
            name="level"
            label="Level"
            options={LEVEL_OPTIONS}
            placeholder="Select level"
          />
          <SwitchField
            control={c}
            name="isActive"
            label="Active"
            description="Inactive offices are hidden from farmers."
          />
        </>
      ),
    },
    {
      title: "Location",
      heading: "Location",
      description: "Where is this office?",
      icon: MapPin,
      fields: ["districtId", "municipalityId"],
      content: (
        <>
          <SelectField
            control={c}
            name="districtId"
            label="District"
            numeric
            options={toOptions(districts)}
            placeholder="Select district"
            onChange={() => form.setValue("municipalityId", undefined)}
          />
          <SelectField
            control={c}
            name="municipalityId"
            label={
              level === "municipal" ? "Municipality" : "Municipality (optional)"
            }
            numeric
            disabled={!districtId}
            options={toOptions(muniOptions)}
            placeholder={
              districtId ? "Select municipality" : "Select a district first"
            }
          />
        </>
      ),
    },
    {
      title: "Contact",
      heading: "Contact",
      description: "How can farmers reach this office?",
      icon: Phone,
      fields: ["phone", "whatsappNo", "email", "address"],
      content: (
        <>
          <PhoneField control={c} name="phone" label="Phone" />
          <PhoneField control={c} name="whatsappNo" label="WhatsApp number" />
          <TextField
            control={c}
            name="email"
            label="Email (optional)"
            type="email"
          />
          <TextareaField
            control={c}
            name="address"
            label="Address (optional)"
            rows={3}
          />
        </>
      ),
    },
  ];

  return (
    <MultiStepForm
      form={form}
      steps={steps}
      successMessage="Office created"
      redirectTo="/admin/offices"
      submitLabel="Save office"
      onSubmit={(v) =>
        formSubmit({
          ...v,
          phone: toE164(v.phone),
          whatsappNo: toE164(v.whatsappNo),
          email: v.email || undefined,
        })
      }
      review={(v) => [
        {
          section: "Office",
          rows: [
            ["Name", orDash(v.name)],
            ["Level", labelOfValue(LEVEL_OPTIONS, v.level)],
            ["Status", v.isActive ? "Active" : "Inactive"],
          ],
        },
        {
          section: "Location",
          rows: [
            ["District", labelOfId(districts, v.districtId)],
            ["Municipality", labelOfId(municipalities, v.municipalityId)],
          ],
        },
        {
          section: "Contact",
          rows: [
            ["Phone", v.phone ? `+977 ${v.phone}` : "—"],
            ["WhatsApp", v.whatsappNo ? `+977 ${v.whatsappNo}` : "—"],
            ["Email", orDash(v.email)],
            ["Address", orDash(v.address)],
          ],
        },
      ]}
    />
  );
}
