const resettableFields = [
  "decisionDate",
  "eDate",
  "endDate",
  "originalExpectedIncome",
  "incomeBeforeEDate",
  "incomeAfterEndDate",
  "selfEmployedIncome",
  "actualIncomeInAwardPeriod",
  "revisionDecisionDate",
  "revisionEffectiveDate",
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

export function migrateRevisionDateField(saved) {
  if (!saved || typeof saved !== "object") return saved;

  const { revisionDate, ...currentFields } = saved;

  if (
    !("revisionEffectiveDate" in currentFields) &&
    revisionDate !== undefined
  ) {
    return {
      ...currentFields,
      revisionEffectiveDate: revisionDate,
    };
  }

  return currentFields;
}
