import NewStaffForm from "@/components/shared/form/newStaffForm";
import { District } from "@/hooks/use-districts";
import {  getDistricts, searchAgriOffices } from "@/server/services/references";

export default async function NewStaffPage() {
  const [districts, office] = await Promise.all([
    getDistricts(),
    searchAgriOffices()
  ]);
  return (
    <main>
      <NewStaffForm offices={office} districts={districts} />
    </main>
  );
}
