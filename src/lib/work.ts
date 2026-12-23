// What someone does and the fields they're in or curious about. Lets a post reach "tech students" or
// "working professionals". People say this about themselves, so it's for relevance, not for secrets.
export const WORK_KINDS = [
  { id: "student", label: "Student", many: "Students" },
  { id: "working", label: "Working professional", many: "Working professionals" },
  { id: "founder", label: "Founder or freelancer", many: "Founders and freelancers" },
] as const;
export const FIELDS = [
  { id: "tech", label: "Tech" },
  { id: "business", label: "Business and startups" },
  { id: "design", label: "Design" },
  { id: "finance", label: "Finance" },
  { id: "health", label: "Health" },
  { id: "science", label: "Science and engineering" },
  { id: "arts", label: "Film, music and arts" },
  { id: "public", label: "Law and government" },
] as const;
export const MAX_FIELDS = 3;
export type WorkKind = (typeof WORK_KINDS)[number]["id"];
export type Field = (typeof FIELDS)[number]["id"];

export const isWorkKind = (x: unknown): x is WorkKind => WORK_KINDS.some((k) => k.id === x);
export const cleanFields = (x: unknown, max: number = FIELDS.length): Field[] => (Array.isArray(x) ? FIELDS.map((f) => f.id).filter((id) => x.includes(id)).slice(0, max) : []);
export const cleanKinds = (x: unknown): WorkKind[] => (Array.isArray(x) ? WORK_KINDS.map((k) => k.id).filter((id) => x.includes(id)) : []);
export const kindLabel = (id: unknown) => WORK_KINDS.find((k) => k.id === id)?.label ?? "";
export const fieldLabel = (id: unknown) => FIELDS.find((f) => f.id === id)?.label ?? "";
