import NewStaffForm from "@/components/shared/form/newStaffForm";
import { District } from "@/hooks/use-districts";
import { getAgriOffices, getDistricts } from "@/server/services/references";



export default async function NewStaffPage() {
  const [districts, office] = await Promise.all([getDistricts(),getAgriOffices()])
  console.log(districts)
  console.log(office)
  return(
    <main>
      <NewStaffForm offices={office} districts={districts}/>
    </main>
  )
}
