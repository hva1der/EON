import { formatDate, formatNumbers } from "./format.js";

export const missingRevisionDecisionDateWarning =
  "Vedtaksdato for revurdering mangler. Bruker alternativ tekst.";

export const revisionFallbackText = "i løpet av etteroppgjørsåret";

export function createRevisionText(values, calculated) {
  if (
    !calculated.hasRevisionEffectiveDate ||
    !calculated.hasRevisedIncome
  ) {
    return null;
  }

  const direction =
    calculated.revisedIncome > calculated.originalExpectedIncome
      ? "oppjustert"
      : "nedjustert";
  const prefix =
    `Den forventede inntekten ble ${direction} til ` +
    `${formatNumbers(values.revisedIncome)} kroner fra ` +
    `${formatDate(values.revisionEffectiveDate).date}, ved revurdering`;

  if (String(values.revisionDecisionDate ?? "").trim()) {
    return {
      text: `${prefix} av ${formatDate(values.revisionDecisionDate).date}.`,
      unapproved: false,
    };
  }

  return {
    text: `${prefix} ${revisionFallbackText}.`,
    highlightText: revisionFallbackText,
    unapproved: true,
  };
}
