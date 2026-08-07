import { describe, expect, it } from "vitest";
import { createDefaultValues } from "./defaultValues.js";

describe("default values", () => {
  it("uses the preceding year with a 2024 floor", () => {
    expect(createDefaultValues(new Date(2026, 0, 1)).EOyear).toBe("2025");
    expect(createDefaultValues(new Date(2024, 0, 1)).EOyear).toBe("2024");
  });

  it("starts date inputs blank and income amounts at zero", () => {
    const values = createDefaultValues(new Date(2026, 0, 1));

    expect(values.decisionDate).toBe("");
    expect(values.eDate).toBe("");
    expect(values.endDate).toBe("");
    expect(values.originalExpectedIncome).toBe("0");
    expect(values.incomeBeforeEDate).toBe("0");
    expect(values.incomeAfterEndDate).toBe("0");
    expect(values.actualIncomeInAwardPeriod).toBe("0");
    expect(values.selfEmployedIncome).toBe("0");
    expect(values.revisionDecisionDate).toBe("");
    expect(values.revisionEffectiveDate).toBe("");
  });
});
