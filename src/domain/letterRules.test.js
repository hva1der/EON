import { describe, expect, it } from "vitest";
import { defaultValues } from "./defaultValues.js";
import { generateLetter, selectTextParts } from "./letterRules.js";
import { unapprovedCentralTextWarning } from "./laterYearTexts.js";
import { defaultBothBeforeAfterGolden } from "./goldenLetters/default-both-before-after.js";

const validDefaultValues = {
  ...defaultValues,
  decisionDate: "160625",
  eDate: "010525",
};

const bothBeforeAfterValues = {
  ...validDefaultValues,
  EOyear: "2025",
  endDate: "311025",
  originalExpectedIncome: "100000",
  incomeBeforeEDate: "50000",
  incomeAfterEndDate: "5000",
  selfEmployedIncome: "11000",
  actualIncomeInAwardPeriod: "73000",
};

describe("letter selection", () => {
  it("blocks the blank default dates until they are entered", () => {
    const result = generateLetter(defaultValues);

    expect(result.letterText).toBe("");
    expect(result.checks.errors).toContain("Vedtaksdato mangler.");
    expect(result.checks.errors).toContain("Virkningstidspunkt mangler.");
  });

  it("selects both-before-and-after sections from matching case values", () => {
    expect(selectTextParts(bothBeforeAfterValues)).toEqual([
      "intro",
      "section1E",
      "section2D",
      "section3A",
    ]);
  });

  it("uses revision text when a revision date is entered", () => {
    expect(
      selectTextParts({
        ...bothBeforeAfterValues,
        endDate: "311225",
        incomeAfterEndDate: "0",
        revisionDate: "010925",
        revisedIncome: "83000",
      }),
    ).toContain("section2B");
  });

  it("blocks when revision date exists without revised income", () => {
    const result = generateLetter({
      ...bothBeforeAfterValues,
      revisionDate: "010925",
      revisedIncome: "",
    });

    expect(result.letterText).toBe("");
    expect(result.checks.errors).toContain(
      "Revurderingsdato er fylt ut. Revidert inntekt må fylles ut.",
    );
  });

  it("blocks revised income without a revision date instead of crashing", () => {
    const result = generateLetter({
      ...bothBeforeAfterValues,
      revisionDate: "",
      revisedIncome: "83000",
    });

    expect(result.letterText).toBe("");
    expect(result.checks.errors).toContain(
      "Revidert inntekt er fylt ut. Revurderingsdato må fylles ut.",
    );
  });

  it("blocks negative income values", () => {
    const result = generateLetter({
      ...bothBeforeAfterValues,
      actualIncomeInAwardPeriod: "-1000",
    });

    expect(result.letterText).toBe("");
    expect(result.checks.errors).toContain(
      "Faktisk inntekt i innvilget periode kan ikke være negativ.",
    );
  });

  it("enforces revision-date boundaries", () => {
    const beforeEffectiveDate = generateLetter({
      ...bothBeforeAfterValues,
      revisionDate: "010425",
      revisedIncome: "83000",
    });
    const notFirstOfMonth = generateLetter({
      ...bothBeforeAfterValues,
      revisionDate: "150625",
      revisedIncome: "83000",
    });
    const afterEOYear = generateLetter({
      ...bothBeforeAfterValues,
      revisionDate: "010126",
      revisedIncome: "83000",
    });

    expect(beforeEffectiveDate.checks.errors).toContain(
      "Revurderingsdato kan ikke være før virkningstidspunktet.",
    );
    expect(notFirstOfMonth.checks.errors).toContain(
      "Revurderingsdato må være første dag i måneden.",
    );
    expect(afterEOYear.checks.errors).toContain(
      "Revurderingsdato kan ikke være etter 31. desember i EO-året.",
    );
  });

  it("uses later-year whole-year text when EO year is after eDate year and endDate is blank", () => {
    const result = generateLetter({
      ...validDefaultValues,
      EOyear: "2025",
      eDate: "010524",
      endDate: "",
      originalExpectedIncome: "100000",
      actualIncomeInAwardPeriod: "120000",
    });

    expect(
      selectTextParts({
        ...validDefaultValues,
        EOyear: "2025",
        eDate: "010524",
        endDate: "",
      }),
    ).toEqual(["laterYearWholeYear"]);
    expect(result.letterText).toContain(
      "har mottatt stønaden gjennom hele 2025",
    );
    expect(result.calculated.awardLength).toBe(12);
    expect(result.checks.errors).not.toContain("Opphørsdato mangler.");
  });

  it("uses day after endDate for later-year stopped text", () => {
    const result = generateLetter({
      ...validDefaultValues,
      EOyear: "2025",
      eDate: "010524",
      endDate: "310825",
    });

    expect(result.letterText).toContain(
      "Din omstillingsstønad ble opphørt fra 1. september 2025.",
    );
    expect(result.calculated.awardLength).toBe(8);
  });

  it("omits carried-over sentence when carriedOverIncome is false", () => {
    const result = generateLetter({
      ...validDefaultValues,
      EOyear: "2025",
      eDate: "010524",
      endDate: "",
      carriedOverIncome: false,
    });

    expect(result.letterText).not.toContain("Denne inntekten er videreført");
  });

  it("uses the unapproved carried-over notice with EO-year substitutions", () => {
    const result = generateLetter({
      ...validDefaultValues,
      EOyear: "2025",
      eDate: "010424",
      endDate: "",
      carriedOverIncome: true,
    });
    const carriedOverSegment = result.letterBlocks
      .flatMap((block) => block.segments)
      .find((segment) =>
        segment.text.includes("Du har ikke opplyst om endret forventet inntekt"),
      );

    expect(result.letterText).toContain(
      "Du har ikke opplyst om endret forventet inntekt for 2025. Vi har derfor videreført forventet inntekt som opplyst av deg for 2024.",
    );
    expect(carriedOverSegment?.highlight).toBe("unapproved");
    expect(result.checks.warnings).toContain(unapprovedCentralTextWarning);
  });

  it("uses upward revision text in a later-year letter", () => {
    const result = generateLetter({
      ...validDefaultValues,
      EOyear: "2025",
      eDate: "010424",
      endDate: "",
      originalExpectedIncome: "82480",
      revisionDate: "010425",
      revisedIncome: "479700",
    });

    expect(result.letterText).toContain(
      "Den forventede inntekten ble oppjustert til 479 700 kroner ved revurdering av 1. april 2025.",
    );
  });

  it("uses downward revision text in a later-year letter", () => {
    const result = generateLetter({
      ...validDefaultValues,
      EOyear: "2025",
      eDate: "010424",
      endDate: "",
      originalExpectedIncome: "500000",
      revisionDate: "010925",
      revisedIncome: "400000",
    });

    expect(result.letterText).toContain(
      "Den forventede inntekten ble nedjustert til 400 000 kroner ved revurdering av 1. september 2025.",
    );
  });

  it("marks unapproved later-year snippets for preview and warning", () => {
    const result = generateLetter({
      ...validDefaultValues,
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

  it("blocks years and effective dates before 2024", () => {
    const result = generateLetter({
      ...bothBeforeAfterValues,
      EOyear: "2023",
      eDate: "311223",
    });

    expect(result.letterText).toBe("");
    expect(result.checks.errors).toContain("EO-år kan ikke være før 2024.");
    expect(result.checks.errors).toContain(
      "Virkningstidspunkt kan ikke være før 01.01.2024.",
    );
  });

  it("blocks effective dates after the EO year", () => {
    const result = generateLetter({
      ...bothBeforeAfterValues,
      endDate: "",
      eDate: "010126",
    });

    expect(result.letterText).toBe("");
    expect(result.checks.errors).toContain(
      "Virkningstidspunkt kan ikke være etter 31. desember i EO-året.",
    );
  });

  it("rounds calculated summary values to whole kroner", () => {
    const result = generateLetter({
      ...bothBeforeAfterValues,
      actualIncomeInAwardPeriod: "73000,6",
    });

    expect(result.checks.summary).toContainEqual([
      "Faktisk inntekt",
      "73 001 kr",
    ]);
  });

  it("allows a blank termination date and uses the EO-year end", () => {
    const result = generateLetter({
      ...bothBeforeAfterValues,
      eDate: "010125",
      endDate: "",
      incomeAfterEndDate: "5000",
    });

    expect(result.checks.errors).not.toContain("Opphørsdato mangler.");
    expect(result.calculated.awardLength).toBe(12);
    expect(result.calculated.incomeBeforeEDate).toBe(0);
    expect(result.calculated.incomeAfterEndDate).toBe(0);
    expect(result.selectedParts).toContain("section1C");
  });

  it("requires a termination date to be within the EO year and at month end", () => {
    const outsideYear = generateLetter({
      ...bothBeforeAfterValues,
      endDate: "311226",
    });
    const midMonth = generateLetter({
      ...bothBeforeAfterValues,
      endDate: "151025",
    });

    expect(outsideYear.checks.errors).toContain(
      "Opphørsdato må være innenfor EO-året.",
    );
    expect(midMonth.checks.errors).toContain(
      "Opphørsdato må være siste dag i måneden.",
    );
  });

  it("blocks output until post-termination income is reviewed after a date change", () => {
    const result = generateLetter({
      ...bothBeforeAfterValues,
      incomeAfterEndDateNeedsReview: true,
    });

    expect(result.letterText).toBe("");
    expect(result.checks.errors).toContain(
      "Opphørsdato er endret. Inntekt etter opphør må kontrolleres på nytt.",
    );
  });
});

describe("golden output", () => {
  it("matches the saved manually drafted letter for the fixture variables", () => {
    expect(generateLetter(bothBeforeAfterValues).letterText).toBe(
      defaultBothBeforeAfterGolden,
    );
  });
});
