import { getDistricts } from "@/server/services/references";
import { DistrictList } from "./_components/districtWrapper";


export default async function DistrictPage() {
  const districts = await getDistricts();

  return (
    <DistrictList
      initialDistricts={districts}
      valid={true}
    />
  );
}
