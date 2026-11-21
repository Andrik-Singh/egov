"use client";

import { useState } from "react";
import { Controller } from "react-hook-form";
import { MapPin, Loader2, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FormField } from "@/components/shared/form-field";
import { useDistricts } from "@/hooks/use-districts";
import { useMunicipalities } from "@/hooks/use-municipalities";
import { useTranslations } from "@/components/providers/translation-provider";

interface LocationFieldsProps {
  form: any;
}

export function LocationFields({ form }: LocationFieldsProps) {
  const { t } = useTranslations();
  const { options: districtOptions, isLoading: districtsLoading } =
    useDistricts();
  const watchedDistrictId = form.watch("districtId");
  const { options: municipalityOptions, isLoading: municipalitiesLoading } =
    useMunicipalities(watchedDistrictId || 0);
  const [isGettingGPS, setIsGettingGPS] = useState(false);

  const handleGetGPS = async () => {
    if (!navigator.geolocation) {
      alert(
        t("reports.geolocationNotSupported") ||
          "Geolocation is not supported by your browser",
      );
      return;
    }

    setIsGettingGPS(true);
    try {
      const position = await new Promise<GeolocationPosition>(
        (resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0,
          });
        },
      );

      form.setValue("latitude", position.coords.latitude);
      form.setValue("longitude", position.coords.longitude);
    } catch (error) {
      let message = t("reports.geolocationError") || "Failed to get location";
      if (error instanceof GeolocationPositionError) {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            message =
              t("reports.geolocationDenied") || "Location access was denied";
            break;
          case error.POSITION_UNAVAILABLE:
            message =
              t("reports.geolocationUnavailable") ||
              "Location information is unavailable";
            break;
          case error.TIMEOUT:
            message =
              t("reports.geolocationTimeout") || "Location request timed out";
            break;
        }
      }
      alert(message);
    } finally {
      setIsGettingGPS(false);
    }
  };

  return (
    <div className="space-y-4">
      <FormField
        label={t("reports.district") + " *"}
        error={form.formState.errors.districtId?.message}
        required
      >
        <Controller
          name="districtId"
          control={form.control}
          render={({ field }) => (
            <Select onValueChange={field.onChange} defaultValue={field.value}>
              <SelectTrigger disabled={districtsLoading}>
                <SelectValue placeholder={t("common.select")} />
              </SelectTrigger>
              <SelectContent>
                {districtOptions.map((district) => (
                  <SelectItem
                    key={district.value}
                    value={district.value.toString()}
                  >
                    {district.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      <FormField
        label={t("reports.municipality")}
        error={form.formState.errors.municipalityId?.message}
      >
        <Controller
          name="municipalityId"
          control={form.control}
          render={({ field }) => (
            <Select onValueChange={field.onChange} defaultValue={field.value}>
              <SelectTrigger
                disabled={municipalitiesLoading || !watchedDistrictId}
              >
                <SelectValue placeholder={t("common.select")} />
              </SelectTrigger>
              <SelectContent>
                {municipalityOptions.map((muni) => (
                  <SelectItem key={muni.value} value={muni.value.toString()}>
                    {muni.label}
                  </SelectItem>
                ))}
                {municipalityOptions.length === 0 && watchedDistrictId && (
                  <SelectItem value="" disabled>
                    {t("reports.noMunicipalities") ||
                      "No municipalities in this district"}
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          )}
        />
        {!watchedDistrictId && (
          <p className="text-xs text-muted-foreground">
            {t("reports.selectDistrictFirst") || "Select a district first"}
          </p>
        )}
      </FormField>

      <div className="grid gap-4 md:grid-cols-3">
        <FormField
          label={t("reports.ward")}
          error={form.formState.errors.wardNo?.message}
        >
          <Controller
            name="wardNo"
            control={form.control}
            render={({ field }) => (
              <Input
                type="number"
                min={1}
                max={35}
                placeholder={t("reports.wardPlaceholder") || "1-35"}
                {...field}
              />
            )}
          />
        </FormField>

        <FormField label={t("reports.latitude")}>
          <Controller
            name="latitude"
            control={form.control}
            render={({ field }) => (
              <Input
                type="number"
                step="0.000001"
                min={-90}
                max={90}
                placeholder={
                  t("reports.latitudePlaceholder") || "Auto-filled by GPS"
                }
                {...field}
                readOnly
              />
            )}
          />
        </FormField>

        <FormField label={t("reports.longitude")}>
          <Controller
            name="longitude"
            control={form.control}
            render={({ field }) => (
              <Input
                type="number"
                step="0.000001"
                min={-180}
                max={180}
                placeholder={
                  t("reports.longitudePlaceholder") || "Auto-filled by GPS"
                }
                {...field}
                readOnly
              />
            )}
          />
        </FormField>
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={handleGetGPS}
        disabled={isGettingGPS}
        className="w-full sm:w-auto"
      >
        {isGettingGPS ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
            {t("reports.gettingLocation") || "Getting location..."}
          </>
        ) : (
          <>
            <Navigation className="h-4 w-4 mr-2" />
            {t("reports.useGps") || "Use GPS"}
          </>
        )}
      </Button>

      <p className="text-xs text-muted-foreground">
        {t("reports.gpsOptional") ||
          "GPS coordinates are optional. They help pinpoint the exact location."}
      </p>
    </div>
  );
}
