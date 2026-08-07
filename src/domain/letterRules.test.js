import { describe, expect, it } from "vitest";
import { defaultValues } from "./defaultValues.js";
import { generateLetter, selectTextParts } from "./letterRules.js";
import { unapprovedCentralTextWarning } from "./laterYearTexts.js";
import { missingRevisionDecisionDateWarning } from "./revisionText.js";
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
        revisionEffectiveDate: "010925",
        revisedIncome: "83000",
      }),
    ).toContain("section2B");
  });

  it("blocks when revision date exists without revised income", () => {
    const result = generateLetter({
      ...bothBeforeAfterValues,
      revisionEffectiveDate: "010925",
      revisedIncome: "",
    });

    expect(result.letterText).toBe("");
    expect(result.checks.errors).toContain(
      "Virkningstidspunkt for revurdering er fylt ut. Revidert inntekt må fylles ut.",
    );
  });

  it("blocks revised income without a revision date instead of crashing", () => {
    const result = generateLetter({
      ...bothBeforeAfterValues,
      revisionEffectiveDate: "",
      revisedIncome: "83000",
    });

    expect(result.letterText).toBe("");
    expect(result.checks.errors).toContain(
      "Revidert inntekt er fylt ut. Virkningstidspunkt for revurdering må fylles ut.",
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
      revisionEffectiveDate: "010425",
      revisedIncome: "83000",
    });
    const notFirstOfMonth = generateLetter({
      ...bothBeforeAfterValues,
      revisionEffectiveDate: "150625",
      revisedIncome: "83000",
    });
    const afterEOYear = generateLetter({
      ...bothBeforeAfterValues,
      revisionEffectiveDate: "010126",
      revisedIncome: "83000",
    });

    expect(beforeEffectiveDate.checks.errors).toContain(
      "Virkningstidspunkt for revurdering kan ikke være før virkningstidspunktet.",
    );
    expect(notFirstOfMonth.checks.errors).toContain(
      "Virkningstidspunkt for revurdering må være første dag i måneden.",
    );
    expect(afterEOYear.checks.errors).toContain(
      "Virkningstidspunkt for revurdering kan ikke være etter 31. desember i EO-året.",
    );
  });

  it("validates the separate revision decision date", () => {
    const result = generateLetter({
      ...bothBeforeAfterValues,
      revisionDecisionDate: "not-a-date",
    });

    expect(result.letterText).toBe("");
    expect(result.checks.errors).toContain(
      "Vedtaksdato for revurdering har ugyldig datoformat.",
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

  it("uses the explicitly replaced later-year expected-income sentence", () => {
    const result = generateLetter({
      ...validDefaultValues,
      EOyear: "2025",
      eDate: "010424",
      endDate: "",
      originalExpectedIncome: "82480",
    });

    expect(result.letterText).toContain(
      "For 2025 ble det lagt til grunn en forventet pensjonsgivende inntekt på 82 480 kroner.",
    );
    expect(result.letterText).not.toContain(
      "Ved innvilgelse av omstillingsstønad ble det lagt til grunn en forventet pensjonsgivende inntekt",
    );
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
      carriedOverIncome: false,
      revisionDecisionDate: "160425",
      revisionEffectiveDate: "010425",
      revisedIncome: "479700",
    });

    expect(result.letterText).toContain(
      "Den forventede inntekten ble oppjustert til 479 700 kroner fra 1. april 2025, ved revurdering av 16. april 2025.",
    );
    expect(result.checks.warnings).not.toContain(
      missingRevisionDecisionDateWarning,
    );
    expect(result.checks.warnings).not.toContain(
      unapprovedCentralTextWarning,
    );
  });

  it("uses and highlights fallback revision text when the decision date is missing", () => {
    const result = generateLetter({
      ...validDefaultValues,
      EOyear: "2025",
      eDate: "010424",
      endDate: "",
      originalExpectedIncome: "500000",
      revisionEffectiveDate: "010925",
      revisedIncome: "400000",
    });
    const fallbackSegment = result.letterBlocks
      .flatMap((block) => block.segments)
      .find((segment) =>
        segment.text.includes("i løpet av etteroppgjørsåret"),
      );

    expect(result.letterText).toContain(
      "Den forventede inntekten ble nedjustert til 400 000 kroner fra 1. september 2025, ved revurdering i løpet av etteroppgjørsåret.",
    );
    expect(fallbackSegment).toEqual({
      text: "i løpet av etteroppgjørsåret",
      highlight: "unapproved",
    });
    expect(result.checks.warnings).toContain(
      missingRevisionDecisionDateWarning,
    );
    expect(result.checks.warnings).toContain(unapprovedCentralTextWarning);
  });

  it("highlights fallback revision text in the same-year letter path", () => {
    const result = generateLetter({
      ...bothBeforeAfterValues,
      endDate: "311225",
      incomeAfterEndDate: "0",
      revisionEffectiveDate: "010925",
      revisedIncome: "83000",
    });

    expect(
      result.letterBlocks
        .flatMap((block) => block.segments)
        .filter((segment) => segment.highlight === "unapproved"),
    ).toEqual([
      {
        text: "i løpet av etteroppgjørsåret",
        highlight: "unapproved",
      },
    ]);
    expect(result.checks.warnings).toContain(
      missingRevisionDecisionDateWarning,
    );
    expect(result.checks.warnings).toContain(unapprovedCentralTextWarning);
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

  it("marks the later-year OBS instruction in dark-orange styling", () => {
    const result = generateLetter({
      ...validDefaultValues,
      EOyear: "2025",
      eDate: "010424",
      endDate: "",
      originalExpectedIncome: "82480",
      actualIncomeInAwardPeriod: "672190",
      carriedOverIncome: false,
    });

    expect(
      result.letterBlocks
        .flatMap((block) => block.segments)
        .find((segment) => segment.text.startsWith("(OBS:")),
    ).toEqual({
      text: "(OBS: Legg til evt. detaljer om andre inntekter som ikke går til fradrag, f.eks: gjenlevendepensjon fra KLP)",
      highlight: "instruction",
    });
    expect(result.checks.warnings).not.toContain(
      unapprovedCentralTextWarning,
    );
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

  it("rounds calculation inputs and floors period values to thousands", () => {
    const result = generateLetter({
      ...bothBeforeAfterValues,
      originalExpectedIncome: "82480,6",
      incomeBeforeEDate: "1234,4",
      incomeAfterEndDate: "567,6",
      actualIncomeInAwardPeriod: "672190,75",
      selfEmployedIncome: "1200,55",
      revisionEffectiveDate: "010825",
      revisedIncome: "479700,6",
    });

    expect(result.checks.summary).toContainEqual([
      "Forventet inntekt",
      "82 481 kr",
    ]);
    expect(result.checks.summary).toContainEqual([
      "Forventet i periode",
      "80 000 kr",
      "82 481 kr − 1 234 kr − 568 kr = 80 679 kr. Avrundet ned til nærmeste tusen: 80 000 kr.",
    ]);
    expect(result.checks.summary).toContainEqual([
      "Forventet etter revurdering",
      "477 000 kr",
      "479 701 kr − 1 234 kr − 568 kr = 477 899 kr. Avrundet ned til nærmeste tusen: 477 000 kr.",
    ]);
    expect(result.checks.summary).toContainEqual([
      "Faktisk inntekt",
      "672 000 kr",
      "Oppgitt: 672 190,75 kr. Brukt i beregning: 672 000 kr.",
    ]);
    expect(result.checks.summary).toContainEqual([
      "Næringsinntekt",
      "1 200,55 kr",
    ]);
  });

  it("only shows the revised expected calculation for revisions", () => {
    const withoutRevision = generateLetter(bothBeforeAfterValues);
    const withRevision = generateLetter({
      ...bothBeforeAfterValues,
      revisionEffectiveDate: "010825",
      revisedIncome: "83000",
    });

    expect(
      withoutRevision.checks.summary.some(
        ([label]) => label === "Forventet etter revurdering",
      ),
    ).toBe(false);
    expect(
      withRevision.checks.summary.some(
        ([label]) => label === "Forventet etter revurdering",
      ),
    ).toBe(true);
  });

  it("blocks business income above actual income", () => {
    const result = generateLetter({
      ...bothBeforeAfterValues,
      selfEmployedIncome: "73000,01",
      actualIncomeInAwardPeriod: "73000",
    });

    expect(result.letterText).toBe("");
    expect(result.checks.errors).toContain(
      "Næringsinntekt kan ikke være høyere enn faktisk inntekt i innvilget periode.",
    );
  });

  it("blocks a revision effective after termination", () => {
    const result = generateLetter({
      ...bothBeforeAfterValues,
      revisionEffectiveDate: "011125",
      revisedIncome: "83000",
    });

    expect(result.letterText).toBe("");
    expect(result.checks.errors).toContain(
      "Virkningstidspunkt for revurdering kan ikke være etter opphørsdato.",
    );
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

  it("ignores post-termination income when the EO period ends on 31 December", () => {
    const result = generateLetter({
      ...bothBeforeAfterValues,
      eDate: "010125",
      endDate: "311225",
      incomeAfterEndDate: "5000",
    });

    expect(result.calculated.incomeAfterEndDate).toBe(0);
    expect(result.calculated.expectedIncomeInAwardPeriod).toBe(100000);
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
