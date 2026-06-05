import { BusinessTabBar } from "@/components/business/BusinessTabBar";

// The marketing cockpit and its sub-pages render inside the (app) shell but get the
// business portal nav instead of the diner nav (the diner BottomNav hides itself on
// /marketing routes).
export default async function MarketingLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <>
      {children}
      <BusinessTabBar id={id} />
    </>
  );
}
