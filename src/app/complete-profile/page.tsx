"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, AlertCircle } from "lucide-react";
import { useTranslations } from "@/components/providers/translation-provider";
import { FormField } from "@/components/shared/form-field";
import { FormError } from "@/components/shared/form-error";
import { cn } from "@/lib/utils";
import { authClient } from "@/lib/auth-client";
import { useToast } from "@/components/ui/use-toast";
import { completeFarmerProfileAction } from "@/server/actions/auth";

const districts = [
  { id: 1, nameEn: "Kathmandu", nameNe: "काठमाडौँ" },
  { id: 2, nameEn: "Lalitpur", nameNe: "ललितपुर" },
  { id: 3, nameNe: "भक्तपुर" },
];

const municipalities = [
  { id: 1, districtId: 1, nameEn: "Kathmandu Metropolitan", nameNe: "काठमाडौँ महानगरपालिका" },
  { id: 2, districtId: 1, nameEn: "Budhanilkantha", nameNe: "बुढानिलकण्ठ" },
  { id: 3, districtId: 2, nameEn: "Lalitpur Metropolitan", nameNe: "ललितपुर महानगरपालिका" },
  { id: 4, districtId: 2, nameEn: "Mahalaxmi", nameNe: "महालक्ष्मी" },
];

export function CompleteProfilePage() {
  const router = useRouter();
  const { t } = useTranslations();
  const { toast } = useToast();

  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fullName, setFullName] = React.useState("");
  const [districtId, setDistrictId] = React.useState<string | null>(null);
  const [municipalityId, setMunicipalityId] = React.useState<string | null>(null);

  const filteredMunicipalities = municipalities.filter(
    (m) => m.districtId === (districtId ? Number(districtId) : 1),
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await completeFarmerProfileAction({
        fullName,
        districtId: districtId ? Number(districtId) : 1,
        municipalityId: municipalityId ? Number(municipalityId) : undefined,
      });
      if (res.error) {
        setError(Object.values(res.error).flat().join(", "));
        return;
      }
      toast({ title: t("auth.profileComplete") });
      router.push("/my");
      router.refresh();
    } catch (err) {
      setError(t("errors.serverError"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-bold font-heading">{t("auth.completeProfile")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("auth.completeProfileDesc")}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField
            label={t("auth.fullName")}
            error={error}
            required
          >
            <Input
              id="fullName"
              type="text"
              placeholder={t("auth.fullNamePlaceholder")}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              disabled={isLoading}
              autoComplete="name"
            />
          </FormField>

          <FormField
            label={t("farmers.district")}
            error={error}
            required
          >
            <Select value={districtId} onValueChange={(v: string | null) => {
              setDistrictId(v);
              setMunicipalityId(null);
            }}>
              <SelectTrigger>
                <SelectValue placeholder={t("common.select")} />
              </SelectTrigger>
              <SelectContent>
                {districts.map((d) => (
                  <SelectItem key={d.id} value={String(d.id)}>
                    {d.nameNe || d.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField
            label={t("farmers.municipality")}
          >
            <Select value={municipalityId} onValueChange={setMunicipalityId}>
              <SelectTrigger>
                <SelectValue placeholder={t("common.select")} />
              </SelectTrigger>
              <SelectContent>
                {filteredMunicipalities.map((m) => (
                  <SelectItem key={m.id} value={String(m.id)}>
                    {m.nameNe || m.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          {error && <FormError message={error} />}
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t("common.loading")}
              </>
            ) : (
              t("auth.completeProfile")
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}

export default CompleteProfilePage;