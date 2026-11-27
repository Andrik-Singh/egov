import { IdOption, toOptions } from "@/components/shared/form/form-helper-components";
import { MunicipalityOption, ReportForm } from "@/components/shared/form/newReportForm";
import { getCrops, getDisease, getDistricts, getMunicipalities } from "@/server/services/references";



export default async function NewReport() {
  const [districts,municipalities,crops,diseases]=await Promise.all([getDistricts(),getMunicipalities(),getCrops(),getDisease()])
  const optionDistrict:IdOption[] = districts.map((d) => ({
    id: d.id,
    label:`${d.nameEn}(${d.nameNe})`
  }))
  const optionMuni:MunicipalityOption[] = municipalities.map((d) => ({
    id: d.id,
    label: `${d.nameEn}(${d.nameNe})`,
    districtId:d.districtId
  }))
  const optionCrop:IdOption[] = crops.map((d) => ({
    id: d.id,
    label:`${d.nameEn}(${d.nameNe})`
  }))
  const optionDiseases:IdOption[] = diseases.map((d) => ({
    id: d.id,
    label:`${d.nameEn}(${d.nameNe})`
  }))
  return (
    <ReportForm districts={optionDistrict} municipalities={optionMuni} crops={optionCrop} diseases={optionDiseases}/>
  )
}
