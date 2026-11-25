import { SearchInput } from "@/components/shared/data-table/search-input";
import { ToggleFilter } from "@/components/shared/data-table/toggle-filter";
import { FilterTabs } from "@/components/shared/data-table/filter-tabs";
import { FilterDropdown } from "@/components/shared/data-table/filter-dropdown";
import type { Option } from "./types";

const ROLE_TABS = [
  { value: "all", label: "All" },
  { value: "admin", label: "Admin" },
  { value: "office", label: "Office" },
  { value: "lab", label: "Lab" },
  { value: "scientist", label: "Scientist" },
  { value: "info", label: "Info" },
];

export function UsersToolbar({
  total,
  districts,
}: {
  total: number;
  districts: Option[];
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <SearchInput placeholder="Search by name or email" />
      <ToggleFilter label="Show banned" paramKey="banned" />
      <FilterTabs tabs={ROLE_TABS} paramKey="role" total={total} />
      <FilterDropdown
        label="Filter"
        menuLabel="District"
        paramKey="districtId"
        allLabel="All districts"
        options={districts.map((d) => ({
          value: String(d.id),
          label: d.label,
        }))}
      />
    </div>
  );
}
