import MunicipalityForm from "@/components/shared/form/newMunicipalityForm";
import { getDistricts } from "@/server/services/references";

export default async function NewMuniciplaitiesPage() {
  const res = await getDistricts();
  const districts = res.map((res) => ({
    id: res.id,
    label: `${res.nameEn}(${res.nameNe})`,
  }));
  return (
    <>
      <MunicipalityForm districts={districts} />
    </>
  );
}
