"use client";

import { useTranslations } from "@/components/providers/translation-provider";
import { AgriOfficeItem } from "@/server/validators/get/references";
import { levelLabel } from "@/types/offices";

const pick = (locale: string, en?: string | null, ne?: string | null) =>
  locale === "ne" && ne ? ne : en;

const waLink = (no: string) => {
  const digits = no.replace(/\D/g, "");
  return `https://wa.me/${digits.length === 10 ? `977${digits}` : digits}`;
};

export function AgriOfficeCard({ office }: { office: AgriOfficeItem }) {
  const { t, locale } = useTranslations();

  const place = [
    pick(locale, office.municipalityNameEn, office.municipalityNameNe),
    pick(locale, office.districtNameEn, office.districtNameNe),
  ]
    .filter(Boolean)
    .join(", ");

  const meta = [office.level ? levelLabel(t, office.level as "npprc" | "district" | "municipal" | "sub_office" | "other" ) : null, place]
    .filter(Boolean)
    .join(" \u00B7 ");

  const rows = [
    office.phone && {
      label: t("agriOffices.phone"),
      value: office.phone,
      href: `tel:${office.phone}`,
    },
    office.whatsappNo && {
      label: t("agriOffices.whatsapp"),
      value: office.whatsappNo,
      href: waLink(office.whatsappNo),
    },
    office.email && {
      label: t("agriOffices.email"),
      value: office.email,
      href: `mailto:${office.email}`,
    },
    office.address && { label: t("agriOffices.address"), value: office.address },
  ].filter(Boolean) as { label: string; value: string; href?: string }[];

  return (
    <article className="flex h-full flex-col rounded-lg border border-[#DDE1E8] border-l-4 border-l-[#E3AE1B] bg-white p-5">
      <h3 className="font-[family-name:var(--font-display)] text-2xl leading-snug">
        {office.name}
      </h3>
      {meta && <p className="mt-1 text-sm text-[#5B6478]">{meta}</p>}

      {rows.length > 0 && (
        <dl className="mt-5 grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-2 border-t border-[#DDE1E8] pt-4 text-sm">
          {rows.map((r) => (
            <div key={r.label} className="contents">
              <dt className="text-[#5B6478]">{r.label}</dt>
              <dd className="break-words">
                {r.href ? (
                  <a
                    href={r.href}
                    className="underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-[#1C2540]"
                    {...(r.href.startsWith("http")
                      ? { target: "_blank", rel: "noreferrer" }
                      : {})}
                  >
                    {r.value}
                  </a>
                ) : (
                  r.value
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}
