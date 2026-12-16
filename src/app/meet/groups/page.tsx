import { redirect } from "next/navigation";

// Groups now live in the Crews tab of Plans; keep old links working.
export default function Groups() {
  redirect("/meet/plans?tab=crews");
}
