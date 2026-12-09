import { describe, expect, it } from "vitest";
import { clockTime, count, expectedRevenue, initials, money, moneyShort, percent, plural, relativeTime, shortDate, websiteHref, websiteLabel } from "./format";

describe("formats (spec 2.10)", () => {
  it("writes money with its $ sign in whole dollars", () => {
    expect(money(48_000)).toBe("$48,000");
    expect(money(468_075.4)).toBe("$468,075");
    expect(money(0)).toBe("$0");
  });

  it("shortens money on chart axes", () => {
    expect(moneyShort(50_000)).toBe("$50k");
    expect(moneyShort(1_200_000)).toBe("$1.2M");
    expect(moneyShort(2_000_000)).toBe("$2M");
    expect(moneyShort(0)).toBe("$0");
  });

  it("writes percentages, counts and plurals", () => {
    expect(percent(75)).toBe("75%");
    expect(percent(68.6)).toBe("69%");
    expect(count(1500)).toBe("1,500");
    expect(plural(1, "deal")).toBe("1 deal");
    expect(plural(312, "deal")).toBe("312 deals");
    expect(plural(2, "activity", "activities")).toBe("2 activities");
  });

  it("writes dates with the year only when it isn't this year", () => {
    expect(shortDate("2026-12-08", "2026-12-09")).toBe("Dec 8");
    expect(shortDate("2027-01-15", "2026-12-09")).toBe("Jan 15, 2027");
  });

  it("writes times in this computer's zone", () => {
    expect(clockTime("2026-12-08T22:30:00Z")).toBe("2:30 PM");
  });

  it("writes how long ago something happened", () => {
    const now = new Date("2026-12-09T20:00:00Z"); // noon here
    expect(relativeTime("2026-12-09T19:59:40Z", now)).toBe("Just now");
    expect(relativeTime("2026-12-09T19:55:00Z", now)).toBe("5 min ago");
    expect(relativeTime("2026-12-09T18:00:00Z", now)).toBe("2 hours ago");
    expect(relativeTime("2026-12-09T19:00:00Z", now)).toBe("1 hour ago");
    expect(relativeTime("2026-12-08T22:00:00Z", now)).toBe("Yesterday");
    expect(relativeTime("2026-12-03T18:00:00Z", now)).toBe("Dec 3");
    expect(relativeTime("2025-11-03T18:00:00Z", now)).toBe("Nov 3, 2025");
  });

  it("links a website, adding https:// when it has no scheme (spec 1.1)", () => {
    expect(websiteHref("harborpine.example")).toBe("https://harborpine.example");
    expect(websiteHref("http://harborpine.example")).toBe("http://harborpine.example");
    expect(websiteHref("HTTPS://harborpine.example/about")).toBe("HTTPS://harborpine.example/about");
    expect(websiteLabel("https://harborpine.example/")).toBe("harborpine.example");
    expect(websiteLabel("harborpine.example")).toBe("harborpine.example");
  });

  it("works out expected revenue (STG-10)", () => {
    expect(expectedRevenue(48_000, 50)).toBe(24_000);
    expect(money(expectedRevenue(12_345, 25))).toBe("$3,086");
  });
});

describe("initials", () => {
  it("takes the first and last names' first letters", () => {
    expect(initials("Ana Silva")).toBe("AS");
    expect(initials("Mary Ann de la Cruz")).toBe("MC");
    expect(initials("cher")).toBe("C");
  });
});
