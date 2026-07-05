import { describe, expect, it } from "vitest";
import { defaultValues } from "./defaultValues.js";
import { generateLetter, selectTextParts } from "./letterRules.js";
import { unapprovedCentralTextWarning } from "./laterYearTexts.js";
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

  it("uses later-year whole-year text when EO year is after eDate year and endDate is blank", () => {
    const result = generateLetter({
      ...defaultValues,
      EOyear: "2025",
      eDate: "010524",
      endDate: "",
      originalExpectedIncome: "100000",
      actualIncomeInAwardPeriod: "120000",
    });

    expect(
      selectTextParts({
        ...defaultValues,
        EOyear: "2025",
        eDate: "010524",
        endDate: "",
      }),
    ).toEqual(["laterYearWholeYear"]);
    expect(result.letterText).toContain(
      "har mottatt stønaden gjennom hele 2025",
    );
    expect(result.checks.errors).not.toContain("Opphørsdato mangler.");
  });

  it("uses day after endDate for later-year stopped text", () => {
    const result = generateLetter({
      ...defaultValues,
      EOyear: "2025",
      eDate: "010524",
      endDate: "310825",
    });

    expect(result.letterText).toContain(
      "Din omstillingsstønad ble opphørt fra 1. september 2025.",
    );
  });

  it("omits carried-over sentence when carriedOverIncome is false", () => {
    const result = generateLetter({
      ...defaultValues,
      EOyear: "2025",
      eDate: "010524",
      endDate: "",
      carriedOverIncome: false,
    });

    expect(result.letterText).not.toContain("Denne inntekten er videreført");
  });

  it("marks unapproved later-year snippets for preview and warning", () => {
    const result = generateLetter({
      ...defaultValues,
      EOyear: "2025",
      eDate: "010524",
      endDate: "310825",
      originalExpectedIncome: "50000",
      actualIncomeInAwardPeriod: "50000",
    });

    expect(result.checks.warnings).toContain(unapprovedCentralTextWarning);
    expect(
      result.letterBlocks.some((block) =>
        block.segments.some((segment) => segment.highlight === "unapproved"),
      ),
    ).toBe(true);
  });
});

describe("golden output", () => {
  it("matches the saved manually drafted letter for default variables", () => {
    expect(generateLetter(defaultValues).letterText).toBe(
      defaultBothBeforeAfterGolden,
    );
  });
});
