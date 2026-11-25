import { muniTypeEnum } from "@/lib/db/schema";


export type MuniType = (typeof muniTypeEnum.enumValues)[number];

export const MUNI_TYPE_LABELS = {
  metropolitan: "Metropolitan City",
  sub_metropolitan: "Sub-Metropolitan City",
  municipality: "Municipality",
  rural_municipality: "Rural Municipality",
} satisfies Record<MuniType, string>;

export const MUNI_TYPES = Object.keys(MUNI_TYPE_LABELS) as MuniType[];
