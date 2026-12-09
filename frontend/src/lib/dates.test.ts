import { describe, expect, it } from "vitest";
import {
  addDaysToDay,
  dayHeading,
  daysLeftInMonth,
  dueLabel,
  followUpGroup,
  fromLocalInput,
  isLate,
  localDay,
  longDate,
  parseDay,
  toDay,
  toLocalInput,
} from "./dates";

const TODAY = "2026-12-09";

describe("days", () => {
  it("runs in a zone behind UTC, so a slip would show", () => {
    expect(new Date(2026, 11, 9).getTimezoneOffset()).toBeGreaterThan(0);
  });

  it("never shifts a day string", () => {
    expect(parseDay("2026-12-10").getDate()).toBe(10);
    expect(toDay(parseDay("2026-12-10"))).toBe("2026-12-10");
    expect(toDay(parseDay("2027-01-01"))).toBe("2027-01-01");
    // The trap this avoids: new Date("2026-12-10") is the 9th here.
    expect(new Date("2026-12-10").getDate()).toBe(9);
    expect(addDaysToDay("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("reads the local day of a time", () => {
    expect(localDay("2026-12-10T03:00:00Z")).toBe("2026-12-09");
  });

  it("shows a time in a When field in local time, and reads it back as UTC", () => {
    expect(toLocalInput("2026-12-09T22:30:00Z")).toBe("2026-12-09T14:30");
    expect(toLocalInput("2026-12-10T03:05:00Z")).toBe("2026-12-09T19:05");
    expect(fromLocalInput("2026-12-09T14:30")).toBe("2026-12-09T22:30:00.000Z");
    expect(fromLocalInput(toLocalInput("2027-07-01T16:45:00Z"))).toBe("2027-07-01T16:45:00.000Z");
  });
});

describe("late deals (LATE-1)", () => {
  it("is late from the day after the close date, and only while open", () => {
    expect(isLate("proposal", "2026-12-08", TODAY)).toBe(true);
    expect(isLate("proposal", TODAY, TODAY)).toBe(false);
    expect(isLate("proposal", "2026-12-10", TODAY)).toBe(false);
    expect(isLate("won", "2026-12-08", TODAY)).toBe(false);
    expect(isLate("lost", "2026-11-01", TODAY)).toBe(false);
  });
});

describe("follow-ups (ACT-3)", () => {
  it("groups around today", () => {
    expect(followUpGroup("2026-12-08", TODAY)).toBe("overdue");
    expect(followUpGroup(TODAY, TODAY)).toBe("today");
    expect(followUpGroup("2026-12-10", TODAY)).toBe("upcoming");
  });

  it("labels the due date", () => {
    expect(dueLabel("2026-12-06", TODAY)).toBe("3 days overdue");
    expect(dueLabel("2026-12-08", TODAY)).toBe("1 day overdue");
    expect(dueLabel(TODAY, TODAY)).toBe("Due today");
    expect(dueLabel("2026-12-10", TODAY)).toBe("Thu, Dec 10");
    expect(dueLabel("2027-01-05", TODAY)).toBe("Tue, Jan 5, 2027");
  });
});

describe("headings and the month", () => {
  it("heads each day in a timeline", () => {
    expect(dayHeading(TODAY, TODAY)).toBe("Today");
    expect(dayHeading("2026-12-08", TODAY)).toBe("Yesterday");
    expect(dayHeading("2026-12-03", TODAY)).toBe("Thursday, December 3");
    expect(dayHeading("2025-12-03", TODAY)).toBe("Wednesday, December 3, 2025");
  });

  it("counts the days left in the month, today included", () => {
    expect(daysLeftInMonth(TODAY)).toBe(23);
    expect(daysLeftInMonth("2026-12-31")).toBe(1);
    expect(daysLeftInMonth("2028-02-01")).toBe(29);
  });

  it("writes the dashboard's date", () => {
    expect(longDate(TODAY)).toBe("Wednesday, December 9");
  });
});
