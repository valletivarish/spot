import { getCurrentUser } from "@/lib/session";
import { RegisterForm } from "./RegisterForm";

export default async function RegisterBusinessPage() {
  const user = await getCurrentUser();
  return <RegisterForm defaultNeighborhood={user?.neighborhood ?? ""} defaultCity={user?.city ?? ""} />;
}
