"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/app/AppContext";
import { AppHeader } from "@/components/app/AppHeader";
import { Button } from "@/components/ui/Button";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { apiPost } from "@/lib/client";

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function NewGroupPage() {
  const router = useRouter();
  const { user } = useApp();
  const [name, setName] = useState("");
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]?.id ?? "");
  const [neighborhood, setNeighborhood] = useState(user?.neighborhood ?? "");
  const [recurringDays, setRecurringDays] = useState<string[]>([]);
  const [recurringTime, setRecurringTime] = useState("");
  const [womenOnly, setWomenOnly] = useState(false);
  const [access, setAccess] = useState<"open" | "request" | "invite">("open");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const isEmpty = !name || !category;

  const toggleDay = (day: string) => {
    if (recurringDays.includes(day)) {
      setRecurringDays(recurringDays.filter((d) => d !== day));
    } else {
      setRecurringDays([...recurringDays, day]);
    }
  };

  const handleCreate = async () => {
    if (isEmpty) return;
    setLoading(true);
    try {
      const res = await apiPost<{ group: { slug: string } }>("/api/groups", {
        name,
        category,
        neighborhood,
        recurringDays,
        recurringTime: recurringTime || undefined,
        womenOnly,
        access,
        description: description || undefined,
      });
      router.push("/groups/" + res.group.slug);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AppHeader title="New group" />
      <div className="space-y-4 p-4">
        <div>
          <label className="mb-2 block text-sm font-semibold text-ink">Name</label>
          <input
            type="text"
            placeholder="Group name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 text-ink outline-none focus:border-coral"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-ink">Category</label>
          <div className="flex flex-wrap gap-2">
            {DEFAULT_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCategory(cat.id)}
                className={`rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${
                  category === cat.id
                    ? "bg-coral text-white"
                    : "bg-surface-2 text-ink hover:bg-surface"
                }`}
              >
                <span className="inline-flex items-center gap-1.5"><CategoryIcon id={cat.id} size={14} /> {cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-ink">Neighborhood</label>
          <input
            type="text"
            placeholder="e.g. HSR Layout"
            value={neighborhood}
            onChange={(e) => setNeighborhood(e.target.value)}
            className="w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 text-ink outline-none focus:border-coral"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-ink">Recurring days</label>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((day, i) => (
              <button
                key={day}
                onClick={() => toggleDay(day)}
                className={`h-10 w-10 rounded-lg font-semibold transition-colors ${
                  recurringDays.includes(day)
                    ? "bg-coral text-white"
                    : "bg-surface-2 text-ink hover:bg-surface"
                }`}
              >
                {DAY_LABELS[i]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-ink">Recurring time</label>
          <input
            type="time"
            value={recurringTime}
            onChange={(e) => setRecurringTime(e.target.value)}
            className="w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 text-ink outline-none focus:border-coral"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={womenOnly}
            onChange={(e) => setWomenOnly(e.target.checked)}
            className="cursor-pointer"
          />
          <span className="text-sm font-medium text-ink">Women only</span>
        </label>

        <div>
          <label className="mb-2 block text-sm font-semibold text-ink">Access</label>
          <SegmentedControl
            value={access}
            onChange={(val) => setAccess(val as "open" | "request" | "invite")}
            options={[
              { id: "open", label: "Open" },
              { id: "request", label: "Request" },
              { id: "invite", label: "Invite" },
            ]}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-ink">Description (optional)</label>
          <textarea
            placeholder="What's this group about?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 text-ink outline-none focus:border-coral"
            rows={3}
          />
        </div>

        <Button
          block
          disabled={isEmpty || loading}
          onClick={handleCreate}
        >
          {loading ? "Creating..." : "Create group"}
        </Button>
      </div>
    </>
  );
}
