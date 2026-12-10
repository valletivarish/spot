import { redirect } from "next/navigation";

// Vibes now lives in the Nearby tab; keep the old deep link working.
export default function Page() {
  redirect("/meet/nearby?tab=rooms");
}
