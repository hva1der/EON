import { describe, expect, it } from "vitest";
import { defaultValues } from "./defaultValues.js";
import { generateLetter, selectTextParts } from "./letterRules.js";
import { defaultBothBeforeAfterGolden } from "./goldenLetters/default-both-before-after.js";

describe("letter selection", () => {
  it("selects both-before-and-after sections from the default values", () => {
    expect(selectTextParts(defaultValues)).toEqual([
      "intro",
      "section1E",
      "section2D",
      "section3A",
    ]);
  });

  it("uses revision text when a revision date is entered", () => {
    expect(
      selectTextParts({
        ...defaultValues,
        endDate: "311225",
        incomeAfterEndDate: "0",
        revisionDate: "180926",
        revisedIncome: "83000",
      }),
    ).toContain("section2B");
  });

  it("warns when revision date exists without revised income", () => {
    const result = generateLetter({
      ...defaultValues,
      revisionDate: "180926",
      revisedIncome: "",
    });

    expect(result.checks.warnings).toContain(
      "Revurderingsdato er fylt ut. Revidert inntekt må fylles ut.",
    );
  });
});

describe("golden output", () => {
  it("matches the saved manually drafted letter for default variables", () => {
    expect(generateLetter(defaultValues).letterText).toBe(
      defaultBothBeforeAfterGolden,
    );
  });
});
