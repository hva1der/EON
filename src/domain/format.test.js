import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatDateInput,
  formatDateInputAtOrAfter,
  formatNumbers,
  parseAmount,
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

  it("clamps input dates to a minimum date", () => {
    expect(formatDateInputAtOrAfter("311223", "010124")).toBe("01.01.2024");
    expect(formatDateInputAtOrAfter("020124", "010124")).toBe("02.01.2024");
  });

  it("parses and formats Norwegian amount input", () => {
    expect(parseAmount("100 000,50 kr")).toBe(100000.5);
    expect(formatNumbers("100000")).toBe("100 000");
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
