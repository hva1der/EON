const resettableFields = [
  "decisionDate",
  "eDate",
  "endDate",
  "originalExpectedIncome",
  "incomeBeforeEDate",
  "incomeAfterEndDate",
  "selfEmployedIncome",
  "actualIncomeInAwardPeriod",
  "revisionDate",
  "revisedIncome",
  "carriedOverIncome",
];

export function hasNonDefaultFormValues(values, defaults) {
  return resettableFields.some(
    (field) => values[field] !== defaults[field],
  );
}

export function resetFormForEOYear(defaults, EOyear) {
  return { ...defaults, EOyear };
}
