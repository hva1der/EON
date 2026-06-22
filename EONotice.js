// TODO: Add ENGLISH text options
//? Shorthand:
// eDate == Effective Date (VTP)

// imports
import {
  formatNumbers,
  formatDate,
  isAwardFullYear,
  findAwardLength,
} from "./utilities.js";

// VARIABLES
// relevant dates
const EOyear = 2025;
const decisionDate = "160625";
const eDate = "010525";
const endDate = "311025";

// amounts
const originalExpectedIncome = 100000.33;
const incomeBeforeEDate = 50000;
const incomeAfterEndDate = 5000;
const selfEmployedIncome = 11000; // this will always be an amount for a whole year
const actualIncomeInAwardPeriod = 73000; //* Currently coded to include SE income in this figure!

// If the benefit has been revised to a different income during the award period:
const revisionDate = "180926";
const revisedIncome = 83000;

// CALCULATED VARIABLES
// text for whether award is for a whole year, or parts of
const isFullYear = isAwardFullYear(EOyear, eDate, endDate)
  ? "hele"
  : "deler av";

// calc number of awarded months
const awardlength = findAwardLength(eDate, endDate);
// original deduction - i.e. income expected to be paid within the benefit period
//! ignores income after termination
const originalIncomeDeduction = originalExpectedIncome - incomeBeforeEDate;
// Original award - entitlement as originally calculated based on EXPECTED income
const originalAwardTotal =
  originalExpectedIncome - incomeBeforeEDate - incomeAfterEndDate;
// Actual entitlement - entitlement calculated by reducing by actual income
const actualEntitlementTotal = 0;
// SE income in awarded period
const selfEmployedIncomeInAwardPeriod = (selfEmployedIncome / 12) * awardlength;
// IF expected income was revised during the award period - determine if it was reduced or increased.
const isRevisedIncomeGreater = revisedIncome > originalExpectedIncome && true;

//
//
// text options
// INTRO
const intro = `Fratrekket er den delen av inntekten din som ikke tas med når vi beregner omstillingsstønaden i etteroppgjørsåret. Ved innvilgelse av omstillingsstønaden ble det lagt til grunn en forventet brutto årsinntekt på ${formatNumbers(originalExpectedIncome)} kroner for hele ${EOyear}.`;

//* SECTION 1
// A - OMS deler av året, med inntektsreduksjon
const section1A = `Du har hatt omstillingsstønad i deler av ${EOyear}. Det vil si at vi trekker fra inntekt som du hadde før du fikk innvilget stønaden. Vi har trukket fra ${formatNumbers(incomeBeforeEDate)} kroner for perioden 1. januar ${EOyear} til ${formatDate(eDate).dayBefore}, ettersom du ble innvilget stønad fra ${formatDate(eDate).date}. Omstillingsstønaden er en del av den pensjonsgivende årsinntekten. Alt du har mottatt i omstillingsstønad i ${EOyear}, er derfor trukket ut av beregningen.  `;

// B - OMS deler av året, UTEN inntektsreduksjon
const section1B = `Du har hatt omstillingsstønad i deler av ${EOyear}. Det vil si at vi i utgangspunktet trekker fra inntekt som du hadde før du fikk innvilget stønaden. Du ble innvilget stønad fra ${formatDate(eDate).date}, men hadde ikke inntekt før innvilgelse. Siden omstillingsstønaden er en del av den pensjonsgivende årsinntekten, er alt du har mottatt i omstillingsstønad i ${EOyear}, trukket ut av beregningen. `;

// C - OMS hele året, ingen annen inntekt
const section1C = `Du har hatt omstillingsstønad i hele ${EOyear}. Omstillingsstønaden er en del av den pensjonsgivende årsinntekten. Det er kun omstillingsstønaden som er trukket ut av beregningen.`;

// D - Opphør av OMS i løpet av året (innvilget fra 01.01.yyyy)
const section1D = `Du har hatt omstillingsstønad i deler av ${EOyear}. Det vil si at vi trekker fra inntekt som du hadde etter stønaden opphørte. Vi har trukket fra ${formatNumbers(incomeAfterEndDate)} kroner for perioden ${formatDate(endDate).dayAfter} til 31. desember ${EOyear}, ettersom stønaden opphørte fra ${formatDate(endDate).dayAfter}.  

Omstillingsstønaden er en del av den pensjonsgivende årsinntekten. Alt du har mottatt i omstillingsstønad i ${EOyear}, er derfor trukket ut av beregningen.  /FYLL UT OM DET ER ANNEN INNTEKT SOM OGSÅ ER TATT UT, SOM FØLGE AV TILSVAR FRA BRUKER ELLER ANNET.) `;

// E - Fratrekk både FØR innvilgelse, og ETTER OPPHØR
const section1E = `Du har hatt omstillingsstønad i deler av ${EOyear}. I etteroppgjøret trekker vi fra inntekt som du hadde før stønaden ble innvilget, og etter stønaden opphørte. Vi har trukket fra ${formatNumbers(incomeBeforeEDate)} kroner for perioden før innvilgelse ${formatDate(eDate).date}, og ${formatNumbers(incomeAfterEndDate)} kroner for perioden etter stønaden opphørte ${formatDate(endDate).date}. Omstillingsstønad regnes som pensjonsgivende årsinntekt, og er derfor også trukket ut av beregningen. `;

// F - Næringsinntekt
//! This paragraph is faulty overall - Needs clarification with Marit/overall routine
//? Suggestion: change to be a generic paragraph appended to any of the above options, f.ex: "Hele eller deler av din inntekt er næringsinntekt, vi har beregnet den slik..."
const section1F = `Du har hatt omstillingsstønad i ${isFullYear} ${EOyear}. Det vil si at vi trekker fra inntekt som du hadde før du fikk innvilget stønaden.  

Vi har trukket fra XXX kroner i lønnsinntekt for perioden 1. januar til 31. januar 2024, ettersom du ble innvilget stønad fra 1. februar 2024. I tillegg har vi i etteroppgjøret trukket fra XXX kroner i næringsinntekt for perioden DATO til DATO ÅR. Total næringsinntekt i ÅR viser XXX kroner. Vi har lagt til grunn en jevn opptjening av næringsinntekt og omregnet dette til månedlige utbetalinger. Vi har trukket fra det du har opptjent av næringsinntekt før innvilgelse.`;

// G - Hvis vi trekker ut mer enn fratrekk ved innvilgelse
//! Must be adapted to include relevant bits from above options!
//* Move straight to section 3 if using this option
const section1G = `Du har hatt omstillingsstønad i deler av ${EOyear}. Det vil si at vi trekker fra inntekt som du hadde før du fikk innvilget stønaden. Vi har trukket fra ${formatNumbers(incomeBeforeEDate)} kroner for perioden 1. januar ${EOyear} til ${formatDate(eDate).dayBefore}, ettersom du ble innvilget stønad fra ${formatDate(eDate).date}.

Etter fratrekk for inntekt opptjent før innvilgelse, er stønaden beregnet etter en forventet inntekt på ${formatNumbers(originalIncomeDeduction)} kroner fra ${formatDate(eDate).date} til 31. desember ${EOyear}. Dette fremgår i vedtak av ${formatDate(decisionDate).date}, og er det beløpet som sammenlignes med din faktiske inntekt for samme periode gjennom det årlige etteroppgjøret.

Omstillingsstønaden er en del av den pensjonsgivende årsinntekten. Alt du har mottatt i omstillingsstønad i ${EOyear}, er derfor trukket ut av beregningen. Vi har også trukket ut ${formatNumbers(incomeBeforeEDate)} kroner, som er inntekt du har opptjent før innvilget periode.

Din faktiske inntekt i innvilget periode har vært ${formatNumbers(actualIncomeInAwardPeriod)} kroner.

Beløpene rundes ned til nærmeste hele tusen. `;

//
//* SECTION 2
//
// A - Samme forventet inntekt i hele EO året
const section2A = `Etter fratrekk for inntekt opptjent før innvilgelse, er stønaden beregnet etter en forventet inntekt på ${formatNumbers(originalIncomeDeduction)} kroner fra ${formatDate(eDate).date} til 31. desember ${EOyear}. Dette fremgår i vedtak av ${formatDate(decisionDate).date}, og er det beløpet som sammenlignes med din faktiske inntekt for samme periode gjennom det årlige etteroppgjøret. Din faktiske inntekt i innvilget periode har vært ${actualIncomeInAwardPeriod} kroner. ${selfEmployedIncome ? `Total næringsinntekt i ${EOyear} viser ${formatNumbers(selfEmployedIncome)} kroner. Vi har lagt til grunn en jevn opptjening av næringsinntekt og omregnet dette til månedlige utbetalinger. Vi har derfor lagt til grunn ${formatNumbers(selfEmployedIncomeInAwardPeriod)} kroner i næringsinntekt for innvilget periode.` : ""}  

Beløpene rundes ned til nærmeste hele tusen. `;

// B - Revurdering av forventet inntekt i EO året
//* assumes that "revisedIncome" is 0 or "" (falsy) if there was no revision. Also only covers a single revision
const section2B = `Etter fratrekk for inntekt opptjent før innvilgelse, er stønaden beregnet etter en forventet inntekt på ${formatNumbers(originalExpectedIncome)} kroner fra ${formatDate(eDate).date} til 31. desember ${EOyear}. ${revisedIncome ? `Den forventede inntekten ble ${isRevisedIncomeGreater ? "oppjustert" : "nedjustert"} til ${formatNumbers(revisedIncome)} kroner ved revurdering av ${formatDate(revisionDate).date}.` : ""}  

Disse beløpene sammenlignes med din faktiske inntekt for samme periode gjennom det årlige etteroppgjøret. Din faktiske inntekt i innvilget periode har vært ${formatNumbers(actualIncomeInAwardPeriod)} kroner. ${selfEmployedIncome ? `Total næringsinntekt i ${EOyear} viser ${formatNumbers(selfEmployedIncome)} kroner. Vi har lagt til grunn en jevn opptjening av næringsinntekt og omregnet dette til månedlige utbetalinger. Vi har derfor lagt til grunn ${formatNumbers(selfEmployedIncomeInAwardPeriod)} kroner i næringsinntekt for innvilget periode.` : ""}  

Beløpene rundes ned til nærmeste hele tusen. `;

// C - Uten inntekt
const section2C = `Ved innvilgelse av omstillingsstønaden ble det lagt til grunn at du ikke hadde inntekt i ${EOyear}. Stønaden er derfor beregnet uten reduksjon for arbeidsinntekt i de månedene du har hatt rett til ytelsen. Dette fremgår i vedtak av ${formatDate(decisionDate).date}. Du har ikke hatt inntekt i denne perioden, og det ser derfor ut til at stønaden er riktig utbetalt. `;

// D - Fratrekk både FØR innvilgelse og ETTER OPPHØR
const section2D = `Stønaden er beregnet etter en forventet inntekt på ${formatNumbers(originalIncomeDeduction)} kroner i innvilget periode, fra ${formatDate(eDate).date} til ${formatDate(endDate).date}. Det er dette beløpet som sammenlignes med din faktiske inntekt for samme periode gjennom det årlige etteroppgjøret. Din faktiske inntekt i innvilget periode har vært ${formatNumbers(actualIncomeInAwardPeriod)} kroner. `;

//* SECTION 3 (used in all letters)
// A - Bruker har hatt inntekt til fradrag
const section3A = `Hvis du har hatt andre inntekter som kan trekkes fra eller mener at opplysningene våre er feil, må du sende oss dokumentasjon på det innen tre uker. Dette kan for eksempel være feriepenger fra avsluttet arbeidsforhold, eller andre uforutsette etterbetalinger i stønadsperioden som er opptjent før du fikk innvilget stønad. Du kan lese mer om hvilke inntekter som skal være med i beregningen på nav.no/omstillingsstonad#etteroppgjor. `;

// B - Ingen inntekt til fradrag
const section3B = `Hvis du har hatt andre inntekter eller at opplysningene våre er feil, må du sende oss dokumentasjon på dette. Du kan lese mer om hvilke inntekter som skal være med i beregningen på nav.no/omstillingsstonad#etteroppgjor. `;

console.log(`${intro}

${section2D}

${section3B}

`);
