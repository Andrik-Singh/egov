import OfficeForm from "@/components/shared/form/newOfficeForm";
import { getAllMunicipality, getDistricts } from "@/server/services/references";

export default async function NewOfficePage() {
  const [resDistricts, resMunicipality] = await Promise.all([
    getDistricts(),
    getAllMunicipality(),
  ]);
  const districts = resDistricts.map((res) => ({
    id: res.id,
    label: `${res.nameEn}(${res.nameNe})`,
  }));
  const municipality = resMunicipality.map((res) => ({
    id: res.id,
    label: `${res.nameEn}(${res.nameNe})`,
    districtId: res.districtId,
  }));
  return (
    <>
      <OfficeForm districts={districts} municipalities={municipality} />
    </>
  );
}
