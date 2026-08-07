import {
  dateParts,
  parseAmount,
  parseNorwegianDate,
  roundDownToNearestThousand,
  roundToWholeKroner,
} from "./format.js";

export function findAwardLength(eDate, endDate) {
  const start = parseNorwegianDate(eDate);
  const end = parseNorwegianDate(endDate);

  return (
    (end.getFullYear() - start.getFullYear()) * 12 +
    end.getMonth() -
    start.getMonth() +
    1
  );
}

export function isAwardFullYear(year, eDate, endDate) {
  const start = parseNorwegianDate(eDate);
  const yearStart = new Date(Number(year), 0, 1);
  const end = dateParts(
    String(endDate ?? "").trim() ? endDate : `3112${year}`,
  );

  return (
    start <= yearStart &&
    end.year === Number(year) &&
    end.month === 11 &&
    end.day === 31
  );
}

export function startsAfterYearStart(year, eDate) {
  const start = dateParts(eDate);
  return start.year === Number(year) && (start.month > 0 || start.day > 1);
}

export function endsBeforeYearEnd(year, endDate) {
  if (!String(endDate ?? "").trim()) return false;

  const end = dateParts(endDate);
  return end.year === Number(year) && (end.month < 11 || end.day < 31);
}

export function calculateValues(values) {
  const hasEndDate = Boolean(String(values.endDate ?? "").trim());
  const yearStart = parseNorwegianDate(`0101${values.EOyear}`);
  const enteredStart = parseNorwegianDate(values.eDate);
  const effectiveStartDate = enteredStart < yearStart
    ? `0101${values.EOyear}`
    : values.eDate;
  const effectiveEndDate = hasEndDate
    ? values.endDate
    : `3112${values.EOyear}`;
  const awardLength = findAwardLength(effectiveStartDate, effectiveEndDate);
  const originalExpectedIncome = parseAmount(values.originalExpectedIncome);
  const hasIncomeBeforePeriod = startsAfterYearStart(
    values.EOyear,
    values.eDate,
  );
  const hasIncomeAfterPeriod = endsBeforeYearEnd(
    values.EOyear,
    values.endDate,
  );
  const incomeBeforeEDate = hasIncomeBeforePeriod
    ? parseAmount(values.incomeBeforeEDate)
    : 0;
  const incomeAfterEndDate = hasIncomeAfterPeriod
    ? parseAmount(values.incomeAfterEndDate)
    : 0;
  const selfEmployedIncome = parseAmount(values.selfEmployedIncome);
  const actualIncomeInAwardPeriod = parseAmount(
    values.actualIncomeInAwardPeriod,
  );
  const revisedIncome = parseAmount(values.revisedIncome);
  const originalIncomeDeduction =
    originalExpectedIncome - incomeBeforeEDate - incomeAfterEndDate;
  const selfEmployedIncomeInAwardPeriod =
    (selfEmployedIncome / 12) * awardLength;
  const calculationOriginalExpectedIncome = roundToWholeKroner(
    originalExpectedIncome,
  );
  const calculationIncomeBeforeEDate = roundToWholeKroner(
    incomeBeforeEDate,
  );
  const calculationIncomeAfterEndDate = roundToWholeKroner(
    incomeAfterEndDate,
  );
  const calculationRevisedIncome = roundToWholeKroner(revisedIncome);
  const expectedIncomeInAwardPeriod = roundDownToNearestThousand(
    calculationOriginalExpectedIncome -
      calculationIncomeBeforeEDate -
      calculationIncomeAfterEndDate,
  );
  const expectedIncomeAfterRevision = roundDownToNearestThousand(
    calculationRevisedIncome -
      calculationIncomeBeforeEDate -
      calculationIncomeAfterEndDate,
  );
  const calculationActualIncomeInAwardPeriod =
    roundDownToNearestThousand(
      roundToWholeKroner(actualIncomeInAwardPeriod),
    );

  return {
    awardLength,
    originalExpectedIncome,
    incomeBeforeEDate,
    incomeAfterEndDate,
    selfEmployedIncome,
    actualIncomeInAwardPeriod,
    revisedIncome,
    originalIncomeDeduction,
    selfEmployedIncomeInAwardPeriod,
    calculationOriginalExpectedIncome,
    calculationIncomeBeforeEDate,
    calculationIncomeAfterEndDate,
    calculationRevisedIncome,
    expectedIncomeInAwardPeriod,
    expectedIncomeAfterRevision,
    calculationActualIncomeInAwardPeriod,
    isFullYear: isAwardFullYear(values.EOyear, values.eDate, values.endDate),
    hasIncomeBeforeStart: hasIncomeBeforePeriod && incomeBeforeEDate > 0,
    hasIncomeAfterEnd: incomeAfterEndDate > 0,
    hasSelfEmployedIncome: selfEmployedIncome > 0,
    hasRevisionEffectiveDate: Boolean(
      String(values.revisionEffectiveDate ?? "").trim(),
    ),
    hasRevisedIncome: Boolean(String(values.revisedIncome ?? "").trim()),
    hasActualIncome: actualIncomeInAwardPeriod > 0,
    startsAfterYearStart: startsAfterYearStart(values.EOyear, values.eDate),
    endsBeforeYearEnd: hasIncomeAfterPeriod,
  };
}
