import { redirect } from "next/navigation";

// The old one-tap "list your business" flow is replaced by the role-gated
// Spot for Business registration (with approval). Send any stale links there.
export default function NewBusinessRedirect() {
  redirect("/for-business/register");
}
