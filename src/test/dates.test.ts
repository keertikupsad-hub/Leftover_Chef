import { describe, expect, it } from "vitest";
import { normalizeDate, toDMY, urgency, daysLeft } from "@/lib/dates";

const now = new Date(2026, 11, 3);
describe("normalizeDate", () => {
  it("reads day-first numeric dates", () => expect(normalizeDate("EXP 25/12/26", now)).toBe("2026-12-25"));
  it("reads month names", () => expect(normalizeDate("Best Before 05 Jan 2027", now)).toBe("2027-01-05"));
  it("reads month + year as last day", () => expect(normalizeDate("Use by Feb 2027", now)).toBe("2027-02-28"));
  it("reads ISO", () => expect(normalizeDate("2027-03-09", now)).toBe("2027-03-09"));
  it("reads relative", () => expect(normalizeDate("in 3 days", now)).toBe("2026-12-06"));
  it("rejects invalid", () => expect(normalizeDate("31/02/2027", now)).toBeNull());
  it("formats dd-mm-yyyy", () => expect(toDMY("2026-12-25")).toBe("25-12-2026"));
});
describe("reminder window", () => {
  it("5 to 3 days before is a reminder", () => {
    expect(urgency(5)).toBe("reminder"); expect(urgency(3)).toBe("reminder"); expect(urgency(6)).toBe("fresh");
  });
  it("counts days", () => expect(daysLeft("2026-12-08", now)).toBe(5));
});
