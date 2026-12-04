import { describe, expect, it } from "vitest";
import { countByDay } from "@/components/ui/DayBars";

describe("countByDay", () => {
  it("counts timestamps into the business's local days, oldest first, ending today", () => {
    const now = new Date("2026-12-04T03:00:00Z"); // Dec 3, 10pm in New York
    const d = countByDay(["2026-12-04T02:00:00Z", "2026-12-03T15:00:00Z", "2026-12-02T12:00:00Z", "2026-11-01T12:00:00Z"], "America/New_York", 3, now);
    expect(d).toEqual([{ date: "2026-12-01", count: 0 }, { date: "2026-12-02", count: 1 }, { date: "2026-12-03", count: 2 }]);
  });
});
