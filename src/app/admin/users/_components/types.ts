export type StaffRow = {
  userId: string;
  name?: string | null;
  email: string;
  roles: string[];
  districtNameNe?: string | null;
  districtNameEn?: string | null;
  officeName?: string | null;
  phoneNumberVerified?: boolean | null;
};

export type Option = { id: number; label: string };

export type TableLabels = {
  name: string;
  email: string;
  roles: string;
  district: string;
  office: string;
  status: string;
  empty: string;
};
