import { officeLevelEnum } from "@/lib/db/schema";


export type OfficeLevel = (typeof officeLevelEnum.enumValues)[number];

export const OFFICE_LEVEL_KEYS = {
  npprc: "agriOffices.level.npprc",
  district: "agriOffices.level.district",
  municipal: "agriOffices.level.municipal",
  sub_office: "agriOffices.level.sub_office",
  other: "agriOffices.level.other",
} satisfies Record<OfficeLevel, string>;

 export type AgriOfficeFilters = {
  q?: string;
  level?: OfficeLevel;
  sort?: "az" | "za";
  districtId?: number;
  municipalityId?: number;
};
export const OFFICE_LEVELS = Object.keys(OFFICE_LEVEL_KEYS) as OfficeLevel[];

export const levelLabel = (t: (key: string) => string, level: OfficeLevel) =>
  t(OFFICE_LEVEL_KEYS[level]);
