// Friends = day. This subtree runs the light theme so it feels like a different
// app from the Dating night.
export default function MeetLayout({ children }: { children: React.ReactNode }) {
  return <div className="theme-day min-h-dvh bg-bg text-ink">{children}</div>;
}
