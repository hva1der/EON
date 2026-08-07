import {
  calculateValues,
  endsBeforeYearEnd,
  isAwardFullYear,
  startsAfterYearStart,
} from "./calculations.js";
import { createApprovedTextParts } from "./approvedTexts.js";
import {
  formatKr,
  formatRoundedKr,
  parseAmount,
  parseNorwegianDate,
} from "./format.js";
import {
  createLaterYearReview,
  isLaterYearReview,
  unapprovedCentralTextWarning,
} from "./laterYearTexts.js";
import {
  createRevisionText,
  missingRevisionDecisionDateWarning,
} from "./revisionText.js";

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
  const revisionText = createRevisionText(values, calculated);

  return {
    letterText,
    letterBlocks: textToBlocks(
      letterText,
      revisionText?.highlightText ?? null,
    ),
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

  if (calculated.hasRevisionEffectiveDate) {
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
  let parsedRevisionEffectiveDate = null;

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

  if (
    parseAmount(values.selfEmployedIncome) >
    parseAmount(values.actualIncomeInAwardPeriod)
  ) {
    errors.push(
      "Næringsinntekt kan ikke være høyere enn faktisk inntekt i innvilget periode.",
    );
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

  if (String(values.revisionDecisionDate ?? "").trim()) {
    try {
      parseNorwegianDate(values.revisionDecisionDate);
    } catch {
      errors.push("Vedtaksdato for revurdering har ugyldig datoformat.");
    }
  }

  if (String(values.revisionEffectiveDate ?? "").trim()) {
    try {
      parsedRevisionEffectiveDate = parseNorwegianDate(
        values.revisionEffectiveDate,
      );
    } catch {
      errors.push(
        "Virkningstidspunkt for revurdering har ugyldig datoformat.",
      );
    }
  }

  if (parsedRevisionEffectiveDate) {
    if (parsedEDate && parsedRevisionEffectiveDate < parsedEDate) {
      errors.push(
        "Virkningstidspunkt for revurdering kan ikke være før virkningstidspunktet.",
      );
    }

    if (parsedRevisionEffectiveDate.getDate() !== 1) {
      errors.push(
        "Virkningstidspunkt for revurdering må være første dag i måneden.",
      );
    }

    const finalDayOfEOYear = new Date(Number(values.EOyear), 11, 31);
    if (parsedRevisionEffectiveDate > finalDayOfEOYear) {
      errors.push(
        "Virkningstidspunkt for revurdering kan ikke være etter 31. desember i EO-året.",
      );
    }

    if (parsedEndDate && parsedRevisionEffectiveDate > parsedEndDate) {
      errors.push(
        "Virkningstidspunkt for revurdering kan ikke være etter opphørsdato.",
      );
    }
  }

  const hasRevisionEffectiveDate = Boolean(
    String(values.revisionEffectiveDate ?? "").trim(),
  );
  const hasRevisedIncome = Boolean(String(values.revisedIncome ?? "").trim());

  if (hasRevisionEffectiveDate && !hasRevisedIncome) {
    errors.push(
      "Virkningstidspunkt for revurdering er fylt ut. Revidert inntekt må fylles ut.",
    );
  }

  if (hasRevisedIncome && !hasRevisionEffectiveDate) {
    errors.push(
      "Revidert inntekt er fylt ut. Virkningstidspunkt for revurdering må fylles ut.",
    );
  }

  return errors;
}

function buildWarnings(values, calculated, selectedKeys) {
  const warnings = [];
  const revisionText = createRevisionText(values, calculated);

  if (revisionText?.unapproved) {
    warnings.push(missingRevisionDecisionDateWarning);

    if (selectedKeys.includes("section2B")) {
      warnings.push(unapprovedCentralTextWarning);
    }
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

  fieldChecks.splice(3, 0, {
    label: "Opphørsdato",
    ok: true,
    optional: true,
  });

  if (String(values.revisionEffectiveDate ?? "").trim()) {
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
    summary: calculated ? buildCalculationSummary(calculated) : [],
  };
}

function buildCalculationSummary(calculated) {
  const rows = [
    ["Periode", `${calculated.awardLength} mnd`],
    [
      "Forventet inntekt",
      formatRoundedKr(calculated.calculationOriginalExpectedIncome),
      inputAmountTooltip(
        calculated.originalExpectedIncome,
        calculated.calculationOriginalExpectedIncome,
      ),
    ],
    [
      "Fratrekk før",
      formatRoundedKr(calculated.calculationIncomeBeforeEDate),
      inputAmountTooltip(
        calculated.incomeBeforeEDate,
        calculated.calculationIncomeBeforeEDate,
      ),
    ],
    [
      "Fratrekk etter",
      formatRoundedKr(calculated.calculationIncomeAfterEndDate),
      inputAmountTooltip(
        calculated.incomeAfterEndDate,
        calculated.calculationIncomeAfterEndDate,
      ),
    ],
    [
      "Forventet i periode",
      formatRoundedKr(calculated.expectedIncomeInAwardPeriod),
      periodAmountTooltip(
        calculated.calculationOriginalExpectedIncome,
        calculated,
        calculated.expectedIncomeInAwardPeriod,
      ),
    ],
  ];

  if (
    calculated.hasRevisionEffectiveDate &&
    calculated.hasRevisedIncome
  ) {
    rows.push([
      "Forventet etter revurdering",
      formatRoundedKr(calculated.expectedIncomeAfterRevision),
      periodAmountTooltip(
        calculated.calculationRevisedIncome,
        calculated,
        calculated.expectedIncomeAfterRevision,
      ),
    ]);
  }

  rows.push(
    [
      "Faktisk inntekt",
      formatRoundedKr(calculated.calculationActualIncomeInAwardPeriod),
      inputAmountTooltip(
        calculated.actualIncomeInAwardPeriod,
        calculated.calculationActualIncomeInAwardPeriod,
      ),
    ],
    ["Næringsinntekt", formatKr(calculated.selfEmployedIncome)],
  );

  return rows;
}

function inputAmountTooltip(inputAmount, calculationAmount) {
  return `Oppgitt: ${formatKr(inputAmount)}. Brukt i beregning: ${formatRoundedKr(calculationAmount)}.`;
}

function periodAmountTooltip(baseIncome, calculated, result) {
  const before = calculated.calculationIncomeBeforeEDate;
  const after = calculated.calculationIncomeAfterEndDate;
  const difference = baseIncome - before - after;

  return `${formatRoundedKr(baseIncome)} − ${formatRoundedKr(before)} − ${formatRoundedKr(after)} = ${formatRoundedKr(difference)}. Avrundet ned til nærmeste tusen: ${formatRoundedKr(result)}.`;
}

function blocksToText(blocks) {
  return blocks
    .map((block) => block.segments.map((segment) => segment.text).join(""))
    .join("\n\n");
}

function textToBlocks(text, highlightedText = null) {
  return text.split("\n\n").map((paragraph) => {
    if (!highlightedText || !paragraph.includes(highlightedText)) {
      return { segments: [{ text: paragraph }] };
    }

    const [before, after] = paragraph.split(highlightedText);
    return {
      segments: [
        ...(before ? [{ text: before }] : []),
        { text: highlightedText, highlight: "unapproved" },
        ...(after ? [{ text: after }] : []),
      ],
    };
  });
}
