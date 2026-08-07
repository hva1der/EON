import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatDateInput,
  formatDateInputAtOrAfter,
  formatNumbers,
  formatRoundedKr,
  parseAmount,
  roundDownToNearestThousand,
  roundToWholeKroner,
} from "./format.js";
import { findAwardLength, isAwardFullYear } from "./calculations.js";

describe("format helpers", () => {
  it("accepts shorthand Norwegian dates and exposes adjacent days", () => {
    expect(formatDate("010525")).toEqual({
      date: "1. mai 2025",
      dayBefore: "30. april 2025",
      dayAfter: "2. mai 2025",
    });
  });

  it("renders shorthand dates for inputs", () => {
    expect(formatDateInput("160625")).toBe("16.06.2025");
  });

  it("accepts slash dates without leading zeroes", () => {
    expect(formatDateInput("1/5/25")).toBe("01.05.2025");
    expect(formatDateInput("1/5/2025")).toBe("01.05.2025");
  });

  it("clamps input dates to a minimum date", () => {
    expect(formatDateInputAtOrAfter("311223", "010124")).toBe("01.01.2024");
    expect(formatDateInputAtOrAfter("020124", "010124")).toBe("02.01.2024");
  });

  it("parses and formats Norwegian amount input", () => {
    expect(parseAmount("100 000,50 kr")).toBe(100000.5);
    expect(parseAmount("12.345")).toBe(12345);
    expect(parseAmount("1.234,50")).toBe(1234.5);
    expect(parseAmount("−1 234,50")).toBe(-1234.5);
    expect(formatNumbers("100000")).toBe("100 000");
  });

  it("rounds calculated currency displays to whole kroner", () => {
    expect(formatRoundedKr("1.234,4")).toBe("1 234 kr");
    expect(formatRoundedKr("1.234,6")).toBe("1 235 kr");
  });

  it("rounds calculation inputs to whole kroner", () => {
    expect(roundToWholeKroner("672 190,18")).toBe(672190);
    expect(roundToWholeKroner("672 190,75")).toBe(672191);
  });

  it("rounds calculation results down to the nearest thousand", () => {
    expect(roundDownToNearestThousand(82480)).toBe(82000);
    expect(roundDownToNearestThousand(672190)).toBe(672000);
  });
});

describe("award calculations", () => {
  it("counts awarded months inclusively", () => {
    expect(findAwardLength("010525", "311025")).toBe(6);
  });

  it("detects a full award year", () => {
    expect(isAwardFullYear("2025", "010125", "311225")).toBe(true);
    expect(isAwardFullYear("2025", "010125", "")).toBe(true);
    expect(isAwardFullYear("2025", "010524", "")).toBe(true);
    expect(isAwardFullYear("2025", "010525", "311225")).toBe(false);
  });
});
