export function createDefaultValues(currentDate = new Date()) {
  return {
    EOyear: String(Math.max(2024, currentDate.getFullYear() - 1)),
    decisionDate: "",
    eDate: "",
    endDate: "",
    originalExpectedIncome: "0",
    incomeBeforeEDate: "0",
    incomeAfterEndDate: "0",
    selfEmployedIncome: "0",
    actualIncomeInAwardPeriod: "0",
    revisionDecisionDate: "",
    revisionEffectiveDate: "",
    revisedIncome: "",
    carriedOverIncome: true,
    incomeAfterEndDateBasis: "",
    incomeAfterEndDateNeedsReview: false,
  };
}

export const defaultValues = createDefaultValues();
