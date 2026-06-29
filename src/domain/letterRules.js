import {
  calculateValues,
  endsBeforeYearEnd,
  isAwardFullYear,
  startsAfterYearStart,
} from "./calculations.js";
import { createApprovedTextParts } from "./approvedTexts.js";
import { formatKr, parseNorwegianDate } from "./format.js";

const requiredFields = [
  ["EOyear", "EO-år"],
  ["decisionDate", "Vedtaksdato"],
  ["eDate", "Virkningstidspunkt"],
  ["endDate", "Opphørsdato"],
  ["originalExpectedIncome", "Forventet inntekt"],
  ["actualIncomeInAwardPeriod", "Faktisk inntekt"],
];

export function generateLetter(values) {
  const errors = validateBlockingFields(values);

  if (errors.length > 0) {
    return {
      letterText: "",
      calculated: null,
      checks: buildChecks(values, null, errors, []),
      selectedParts: [],
    };
  }

  const calculated = calculateValues(values);
  const textParts = createApprovedTextParts(values, calculated);
  const selectedKeys = selectTextParts(values, calculated);
  const letterText = selectedKeys.map((key) => textParts[key]).join("\n\n");
  const warnings = buildWarnings(values, calculated, selectedKeys);

  return {
    letterText,
    calculated,
    checks: buildChecks(values, calculated, errors, warnings),
    selectedParts: selectedKeys,
  };
}

export function selectTextParts(values, calculated = calculateValues(values)) {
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

  for (const [field, label] of requiredFields) {
    if (!String(values[field] ?? "").trim()) {
      errors.push(`${label} mangler.`);
    }
  }

  for (const [field, label] of [
    ["decisionDate", "Vedtaksdato"],
    ["eDate", "Virkningstidspunkt"],
    ["endDate", "Opphørsdato"],
  ]) {
    if (String(values[field] ?? "").trim()) {
      try {
        parseNorwegianDate(values[field]);
      } catch {
        errors.push(`${label} har ugyldig datoformat.`);
      }
    }
  }

  if (String(values.revisionDate ?? "").trim()) {
    try {
      parseNorwegianDate(values.revisionDate);
    } catch {
      errors.push(`Revurderingsdato har ugyldig datoformat.`);
    }
  }

  return errors;
}

function buildWarnings(values, calculated, selectedKeys) {
  const warnings = [];

  if (calculated.hasRevisionDate && !calculated.hasRevisedIncome) {
    warnings.push(
      "Revurderingsdato er fylt ut. Revidert inntekt må fylles ut.",
    );
  }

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
          ["Forventet inntekt", formatKr(calculated.originalExpectedIncome)],
          ["Fratrekk før", formatKr(calculated.incomeBeforeEDate)],
          ["Fratrekk etter", formatKr(calculated.incomeAfterEndDate)],
          ["Inntekt i periode", formatKr(calculated.originalIncomeDeduction)],
          ["Faktisk inntekt", formatKr(calculated.actualIncomeInAwardPeriod)],
          [
            "Næring i periode",
            formatKr(calculated.selfEmployedIncomeInAwardPeriod),
          ],
        ]
      : [],
  };
}
