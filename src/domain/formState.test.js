import { describe, expect, it } from "vitest";
import { defaultValues } from "./defaultValues.js";
import {
  hasNonDefaultFormValues,
  migrateRevisionDateField,
  resetFormForEOYear,
} from "./formState.js";

describe("EO-year form state", () => {
  it("ignores an EO-year-only change", () => {
    expect(
      hasNonDefaultFormValues(
        { ...defaultValues, EOyear: "2026" },
        defaultValues,
      ),
    ).toBe(false);
  });

  it("detects entered case values", () => {
    expect(
      hasNonDefaultFormValues(
        { ...defaultValues, decisionDate: "160625" },
        defaultValues,
      ),
    ).toBe(true);
  });

  it("keeps the new EO year while resetting every other value", () => {
    expect(
      resetFormForEOYear(defaultValues, "2026"),
    ).toEqual({ ...defaultValues, EOyear: "2026" });
  });

  it("migrates the former revisionDate draft field", () => {
    expect(
      migrateRevisionDateField({
        revisionDate: "010425",
        revisedIncome: "479700",
      }),
    ).toEqual({
      revisionEffectiveDate: "010425",
      revisedIncome: "479700",
    });
  });

  it("does not overwrite an existing revisionEffectiveDate", () => {
    expect(
      migrateRevisionDateField({
        revisionDate: "010425",
        revisionEffectiveDate: "010525",
      }),
    ).toEqual({ revisionEffectiveDate: "010525" });
  });
});
