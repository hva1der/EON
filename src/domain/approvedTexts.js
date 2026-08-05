import { formatDate, formatNumbers } from "./format.js";

export function createApprovedTextParts(values, calculated) {
  const isFullYear = calculated.isFullYear ? "hele" : "deler av";
  const formattedEndDate = formatDate(
    String(values.endDate ?? "").trim()
      ? values.endDate
      : `3112${values.EOyear}`,
  );
  const isRevisedIncomeGreater =
    calculated.revisedIncome > calculated.originalExpectedIncome && true;

  return {
    intro: `Fratrekket er den delen av inntekten din som ikke tas med når vi beregner omstillingsstønaden i etteroppgjørsåret. Ved innvilgelse av omstillingsstønaden ble det lagt til grunn en forventet brutto årsinntekt på ${formatNumbers(values.originalExpectedIncome)} kroner for hele ${values.EOyear}.`,

    section1A: `Du har hatt omstillingsstønad i deler av ${values.EOyear}. Det vil si at vi trekker fra inntekt som du hadde før du fikk innvilget stønaden. Vi har trukket fra ${formatNumbers(values.incomeBeforeEDate)} kroner for perioden 1. januar ${values.EOyear} til ${formatDate(values.eDate).dayBefore}, ettersom du ble innvilget stønad fra ${formatDate(values.eDate).date}. Omstillingsstønaden er en del av den pensjonsgivende årsinntekten. Alt du har mottatt i omstillingsstønad i ${values.EOyear}, er derfor trukket ut av beregningen.  `,

    section1B: `Du har hatt omstillingsstønad i deler av ${values.EOyear}. Det vil si at vi i utgangspunktet trekker fra inntekt som du hadde før du fikk innvilget stønaden. Du ble innvilget stønad fra ${formatDate(values.eDate).date}, men hadde ikke inntekt før innvilgelse. Siden omstillingsstønaden er en del av den pensjonsgivende årsinntekten, er alt du har mottatt i omstillingsstønad i ${values.EOyear}, trukket ut av beregningen. `,

    section1C: `Du har hatt omstillingsstønad i hele ${values.EOyear}. Omstillingsstønaden er en del av den pensjonsgivende årsinntekten. Det er kun omstillingsstønaden som er trukket ut av beregningen.`,

    section1D: `Du har hatt omstillingsstønad i deler av ${values.EOyear}. Det vil si at vi trekker fra inntekt som du hadde etter stønaden opphørte. Vi har trukket fra ${formatNumbers(values.incomeAfterEndDate)} kroner for perioden ${formattedEndDate.dayAfter} til 31. desember ${values.EOyear}, ettersom stønaden opphørte fra ${formattedEndDate.dayAfter}.${"  "}

Omstillingsstønaden er en del av den pensjonsgivende årsinntekten. Alt du har mottatt i omstillingsstønad i ${values.EOyear}, er derfor trukket ut av beregningen.  /FYLL UT OM DET ER ANNEN INNTEKT SOM OGSÅ ER TATT UT, SOM FØLGE AV TILSVAR FRA BRUKER ELLER ANNET.) `,

    section1E: `Du har hatt omstillingsstønad i deler av ${values.EOyear}. I etteroppgjøret trekker vi fra inntekt som du hadde før stønaden ble innvilget, og etter stønaden opphørte. Vi har trukket fra ${formatNumbers(values.incomeBeforeEDate)} kroner for perioden før innvilgelse ${formatDate(values.eDate).date}, og ${formatNumbers(values.incomeAfterEndDate)} kroner for perioden etter stønaden opphørte ${formattedEndDate.date}. Omstillingsstønad regnes som pensjonsgivende årsinntekt, og er derfor også trukket ut av beregningen. `,

    section1F: `Du har hatt omstillingsstønad i ${isFullYear} ${values.EOyear}. Det vil si at vi trekker fra inntekt som du hadde før du fikk innvilget stønaden.  

Vi har trukket fra XXX kroner i lønnsinntekt for perioden 1. januar til 31. januar 2024, ettersom du ble innvilget stønad fra 1. februar 2024. I tillegg har vi i etteroppgjøret trukket fra XXX kroner i næringsinntekt for perioden DATO til DATO ÅR. Total næringsinntekt i ÅR viser XXX kroner. Vi har lagt til grunn en jevn opptjening av næringsinntekt og omregnet dette til månedlige utbetalinger. Vi har trukket fra det du har opptjent av næringsinntekt før innvilgelse.`,

    section1G: `Du har hatt omstillingsstønad i deler av ${values.EOyear}. Det vil si at vi trekker fra inntekt som du hadde før du fikk innvilget stønaden. Vi har trukket fra ${formatNumbers(values.incomeBeforeEDate)} kroner for perioden 1. januar ${values.EOyear} til ${formatDate(values.eDate).dayBefore}, ettersom du ble innvilget stønad fra ${formatDate(values.eDate).date}.

Etter fratrekk for inntekt opptjent før innvilgelse, er stønaden beregnet etter en forventet inntekt på ${formatNumbers(calculated.originalExpectedIncome - calculated.incomeBeforeEDate)} kroner fra ${formatDate(values.eDate).date} til 31. desember ${values.EOyear}. Dette fremgår i vedtak av ${formatDate(values.decisionDate).date}, og er det beløpet som sammenlignes med din faktiske inntekt for samme periode gjennom det årlige etteroppgjøret.

Omstillingsstønaden er en del av den pensjonsgivende årsinntekten. Alt du har mottatt i omstillingsstønad i ${values.EOyear}, er derfor trukket ut av beregningen. Vi har også trukket ut ${formatNumbers(values.incomeBeforeEDate)} kroner, som er inntekt du har opptjent før innvilget periode.

Din faktiske inntekt i innvilget periode har vært ${formatNumbers(values.actualIncomeInAwardPeriod)} kroner.

Beløpene rundes ned til nærmeste hele tusen. `,

    section2A: `Etter fratrekk for inntekt opptjent før innvilgelse, er stønaden beregnet etter en forventet inntekt på ${formatNumbers(calculated.originalExpectedIncome - calculated.incomeBeforeEDate)} kroner fra ${formatDate(values.eDate).date} til 31. desember ${values.EOyear}. Dette fremgår i vedtak av ${formatDate(values.decisionDate).date}, og er det beløpet som sammenlignes med din faktiske inntekt for samme periode gjennom det årlige etteroppgjøret. Din faktiske inntekt i innvilget periode har vært ${values.actualIncomeInAwardPeriod} kroner. ${calculated.hasSelfEmployedIncome ? `Total næringsinntekt i ${values.EOyear} viser ${formatNumbers(values.selfEmployedIncome)} kroner. Vi har lagt til grunn en jevn opptjening av næringsinntekt og omregnet dette til månedlige utbetalinger. Vi har derfor lagt til grunn ${formatNumbers(calculated.selfEmployedIncomeInAwardPeriod)} kroner i næringsinntekt for innvilget periode.` : ""}  

Beløpene rundes ned til nærmeste hele tusen. `,

    section2B: `Etter fratrekk for inntekt opptjent før innvilgelse, er stønaden beregnet etter en forventet inntekt på ${formatNumbers(values.originalExpectedIncome)} kroner fra ${formatDate(values.eDate).date} til 31. desember ${values.EOyear}. ${calculated.hasRevisedIncome ? `Den forventede inntekten ble ${isRevisedIncomeGreater ? "oppjustert" : "nedjustert"} til ${formatNumbers(values.revisedIncome)} kroner ved revurdering av ${formatDate(values.revisionDate).date}.` : ""}  

Disse beløpene sammenlignes med din faktiske inntekt for samme periode gjennom det årlige etteroppgjøret. Din faktiske inntekt i innvilget periode har vært ${formatNumbers(values.actualIncomeInAwardPeriod)} kroner. ${calculated.hasSelfEmployedIncome ? `Total næringsinntekt i ${values.EOyear} viser ${formatNumbers(values.selfEmployedIncome)} kroner. Vi har lagt til grunn en jevn opptjening av næringsinntekt og omregnet dette til månedlige utbetalinger. Vi har derfor lagt til grunn ${formatNumbers(calculated.selfEmployedIncomeInAwardPeriod)} kroner i næringsinntekt for innvilget periode.` : ""}  

Beløpene rundes ned til nærmeste hele tusen. `,

    section2C: `Ved innvilgelse av omstillingsstønaden ble det lagt til grunn at du ikke hadde inntekt i ${values.EOyear}. Stønaden er derfor beregnet uten reduksjon for arbeidsinntekt i de månedene du har hatt rett til ytelsen. Dette fremgår i vedtak av ${formatDate(values.decisionDate).date}. Du har ikke hatt inntekt i denne perioden, og det ser derfor ut til at stønaden er riktig utbetalt. `,

    section2D: `Stønaden er beregnet etter en forventet inntekt på ${formatNumbers(calculated.originalIncomeDeduction)} kroner i innvilget periode, fra ${formatDate(values.eDate).date} til ${formattedEndDate.date}. Det er dette beløpet som sammenlignes med din faktiske inntekt for samme periode gjennom det årlige etteroppgjøret. Din faktiske inntekt i innvilget periode har vært ${formatNumbers(values.actualIncomeInAwardPeriod)} kroner. `,

    section3A: `Hvis du har hatt andre inntekter som kan trekkes fra eller mener at opplysningene våre er feil, må du sende oss dokumentasjon på det innen tre uker. Dette kan for eksempel være feriepenger fra avsluttet arbeidsforhold, eller andre uforutsette etterbetalinger i stønadsperioden som er opptjent før du fikk innvilget stønad. Du kan lese mer om hvilke inntekter som skal være med i beregningen på nav.no/omstillingsstonad#etteroppgjor. `,

    section3B: `Hvis du har hatt andre inntekter eller at opplysningene våre er feil, må du sende oss dokumentasjon på dette. Du kan lese mer om hvilke inntekter som skal være med i beregningen på nav.no/omstillingsstonad#etteroppgjor. `,
  };
}
