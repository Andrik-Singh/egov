import { PlantCareHome } from "@/components/shared/homepage/plant-care-home";
import { getRoles, getSession } from "@/lib/auth/session";

export default async function HomePage() {
  const id = await getSession()
  return <PlantCareHome signedIn={id?.session.userId ? true : false}/>;
}
