import {
  calculateValues,
  endsBeforeYearEnd,
  isAwardFullYear,
  startsAfterYearStart,
} from "./calculations.js";
import { createApprovedTextParts } from "./approvedTexts.js";
import {
  formatRoundedKr,
  parseAmount,
  parseNorwegianDate,
} from "./format.js";
import {
  createLaterYearReview,
  isLaterYearReview,
} from "./laterYearTexts.js";

const requiredFields = [
  ["EOyear", "EO-år"],
  ["decisionDate", "Vedtaksdato"],
  ["eDate", "Virkningstidspunkt"],
  ["originalExpectedIncome", "Forventet inntekt"],
  ["actualIncomeInAwardPeriod", "Faktisk inntekt i innvilget periode"],
];

const amountFields = [
  ["originalExpectedIncome", "Forventet inntekt"],
  ["incomeBeforeEDate", "Inntekt før innvilgelse"],
  ["incomeAfterEndDate", "Inntekt etter opphør"],
  ["actualIncomeInAwardPeriod", "Faktisk inntekt i innvilget periode"],
  ["selfEmployedIncome", "Næringsinntekt"],
  ["revisedIncome", "Revidert inntekt"],
];

export function generateLetter(values) {
  const errors = validateBlockingFields(values);

  if (errors.length > 0) {
    return {
      letterText: "",
      letterBlocks: [],
      calculated: null,
      checks: buildChecks(values, null, errors, []),
      selectedParts: [],
    };
  }

  const calculated = calculateValues(values);

  if (isLaterYearReview(values)) {
    const laterYearReview = createLaterYearReview(values, calculated);
    const letterText = blocksToText(laterYearReview.blocks);
    const warnings = buildWarnings(
      values,
      calculated,
      laterYearReview.selectedKeys,
    );

    return {
      letterText,
      letterBlocks: laterYearReview.blocks,
      calculated,
      checks: buildChecks(values, calculated, errors, [
        ...warnings,
        ...laterYearReview.warnings,
      ]),
      selectedParts: laterYearReview.selectedKeys,
    };
  }

  const textParts = createApprovedTextParts(values, calculated);
  const selectedKeys = selectTextParts(values, calculated);
  const letterText = selectedKeys.map((key) => textParts[key]).join("\n\n");
  const warnings = buildWarnings(values, calculated, selectedKeys);

  return {
    letterText,
    letterBlocks: textToBlocks(letterText),
    calculated,
    checks: buildChecks(values, calculated, errors, warnings),
    selectedParts: selectedKeys,
  };
}

export function selectTextParts(values, calculated = calculateValues(values)) {
  if (isLaterYearReview(values)) {
    return String(values.endDate ?? "").trim()
      ? ["laterYearStoppedDuringYear"]
      : ["laterYearWholeYear"];
  }

  return [
    "intro",
    selectSection1(values, calculated),
    selectSection2(values, calculated),
    selectSection3(calculated),
  ];
}

function selectSection1(values, calculated) {
  if (isAwardFullYear(values.EOyear, values.eDate, values.endDate)) {
    return "section1C";
  }

  if (
    startsAfterYearStart(values.EOyear, values.eDate) &&
    endsBeforeYearEnd(values.EOyear, values.endDate)
  ) {
    return "section1E";
  }

  if (startsAfterYearStart(values.EOyear, values.eDate)) {
    return calculated.hasIncomeBeforeStart ? "section1A" : "section1B";
  }

  if (endsBeforeYearEnd(values.EOyear, values.endDate)) {
    return "section1D";
  }

  return "section1C";
}

function selectSection2(values, calculated) {
  if (!calculated.hasActualIncome && calculated.originalExpectedIncome === 0) {
    return "section2C";
  }

  if (calculated.hasRevisionDate) {
    return "section2B";
  }

  if (
    startsAfterYearStart(values.EOyear, values.eDate) &&
    endsBeforeYearEnd(values.EOyear, values.endDate)
  ) {
    return "section2D";
  }

  return "section2A";
}

function selectSection3(calculated) {
  return calculated.hasIncomeBeforeStart || calculated.hasIncomeAfterEnd
    ? "section3A"
    : "section3B";
}

function validateBlockingFields(values) {
  const errors = [];
  let parsedEDate = null;
  let parsedEndDate = null;
  let parsedRevisionDate = null;

  if (Number(values.EOyear) < 2024) {
    errors.push("EO-år kan ikke være før 2024.");
  }

  for (const [field, label] of requiredFields) {
    if (!String(values[field] ?? "").trim()) {
      errors.push(`${label} mangler.`);
    }
  }

  for (const [field, label] of amountFields) {
    if (
      String(values[field] ?? "").trim() &&
      parseAmount(values[field]) < 0
    ) {
      errors.push(`${label} kan ikke være negativ.`);
    }
  }

  for (const [field, label] of [
    ["decisionDate", "Vedtaksdato"],
    ["eDate", "Virkningstidspunkt"],
    ["endDate", "Opphørsdato"],
  ]) {
    if (String(values[field] ?? "").trim()) {
      try {
        const date = parseNorwegianDate(values[field]);
        if (field === "eDate") parsedEDate = date;
        if (field === "endDate") parsedEndDate = date;
        if (field === "eDate" && date < new Date(2024, 0, 1)) {
          errors.push("Virkningstidspunkt kan ikke være før 01.01.2024.");
        }
        if (
          field === "eDate" &&
          date > new Date(Number(values.EOyear), 11, 31)
        ) {
          errors.push(
            "Virkningstidspunkt kan ikke være etter 31. desember i EO-året.",
          );
        }
      } catch {
        errors.push(`${label} har ugyldig datoformat.`);
      }
    }
  }

  if (parsedEndDate) {
    if (parsedEndDate.getFullYear() !== Number(values.EOyear)) {
      errors.push("Opphørsdato må være innenfor EO-året.");
    }

    const finalDayOfMonth = new Date(
      parsedEndDate.getFullYear(),
      parsedEndDate.getMonth() + 1,
      0,
    ).getDate();
    if (parsedEndDate.getDate() !== finalDayOfMonth) {
      errors.push("Opphørsdato må være siste dag i måneden.");
    }

    if (parsedEDate && parsedEndDate < parsedEDate) {
      errors.push("Opphørsdato kan ikke være før virkningstidspunktet.");
    }
  }

  if (values.incomeAfterEndDateNeedsReview) {
    errors.push(
      "Opphørsdato er endret. Inntekt etter opphør må kontrolleres på nytt.",
    );
  }

  if (String(values.revisionDate ?? "").trim()) {
    try {
      parsedRevisionDate = parseNorwegianDate(values.revisionDate);
    } catch {
      errors.push("Revurderingsdato har ugyldig datoformat.");
    }
  }

  if (parsedRevisionDate) {
    if (parsedEDate && parsedRevisionDate < parsedEDate) {
      errors.push(
        "Revurderingsdato kan ikke være før virkningstidspunktet.",
      );
    }

    if (parsedRevisionDate.getDate() !== 1) {
      errors.push("Revurderingsdato må være første dag i måneden.");
    }

    const finalDayOfEOYear = new Date(Number(values.EOyear), 11, 31);
    if (parsedRevisionDate > finalDayOfEOYear) {
      errors.push(
        "Revurderingsdato kan ikke være etter 31. desember i EO-året.",
      );
    }
  }

  const hasRevisionDate = Boolean(String(values.revisionDate ?? "").trim());
  const hasRevisedIncome = Boolean(String(values.revisedIncome ?? "").trim());

  if (hasRevisionDate && !hasRevisedIncome) {
    errors.push("Revurderingsdato er fylt ut. Revidert inntekt må fylles ut.");
  }

  if (hasRevisedIncome && !hasRevisionDate) {
    errors.push("Revidert inntekt er fylt ut. Revurderingsdato må fylles ut.");
  }

  return errors;
}

function buildWarnings(values, calculated, selectedKeys) {
  const warnings = [];

  if (selectedKeys.includes("section1D")) {
    warnings.push(
      "Valgt tekst inneholder en manuell FYLL UT-markering fra godkjent tekstgrunnlag.",
    );
  }

  return warnings;
}

function buildChecks(values, calculated, errors, warnings) {
  const fieldChecks = requiredFields.map(([field, label]) => ({
    label,
    ok: Boolean(String(values[field] ?? "").trim()),
  }));

  fieldChecks.splice(3, 0, {
    label: "Opphørsdato",
    ok: true,
    optional: true,
  });

  if (String(values.revisionDate ?? "").trim()) {
    fieldChecks.push({
      label: "Revidert inntekt",
      ok: Boolean(String(values.revisedIncome ?? "").trim()),
    });
  }

  return {
    ready: errors.length === 0 && warnings.length === 0,
    errors,
    warnings,
    fieldChecks,
    summary: calculated
      ? [
          ["Periode", `${calculated.awardLength} mnd`],
          [
            "Forventet inntekt",
            formatRoundedKr(calculated.originalExpectedIncome),
          ],
          ["Fratrekk før", formatRoundedKr(calculated.incomeBeforeEDate)],
          ["Fratrekk etter", formatRoundedKr(calculated.incomeAfterEndDate)],
          [
            "Inntekt i periode",
            formatRoundedKr(calculated.originalIncomeDeduction),
          ],
          [
            "Faktisk inntekt",
            formatRoundedKr(calculated.actualIncomeInAwardPeriod),
          ],
          [
            "Næring i periode",
            formatRoundedKr(calculated.selfEmployedIncomeInAwardPeriod),
          ],
        ]
      : [],
  };
}

function blocksToText(blocks) {
  return blocks
    .map((block) => block.segments.map((segment) => segment.text).join(""))
    .join("\n\n");
}

function textToBlocks(text) {
  return text.split("\n\n").map((paragraph) => ({
    segments: [{ text: paragraph }],
  }));
}
