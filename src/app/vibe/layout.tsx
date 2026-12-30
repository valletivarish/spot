import { LocationGate } from "@/components/LocationGate";

export default function VibeLayout({ children }: { children: React.ReactNode }) {
  return <LocationGate>{children}</LocationGate>;
}
