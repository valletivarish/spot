import { CitySpotlight } from "@/components/CitySpotlight";
import { landmarksFor } from "@/lib/geo";
import { getCurrentUser } from "@/lib/session";

// Server side, so the tour starts over your own city from the first frame.
export default async function SpotlightPage() {
  const me = await getCurrentUser();
  return <CitySpotlight landmarks={landmarksFor(me?.city)} />;
}
