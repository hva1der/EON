import { dateParts, formatDate, formatNumbers } from "./format.js";
import { createRevisionText } from "./revisionText.js";

export const placeHolderAverageG = 68275;

export const unapprovedCentralTextWarning =
  "Valgt tekst inneholder formuleringer som ikke er godkjent sentralt ennå. De markeres rødt ved utskrift.";

export const averageGPlaceholderWarning =
  "Halvt gjennomsnittlig grunnbeløp bruker midlertidig verdi 68 275 kroner.";

export const manualSpecificationWarning =
  "Kontroller om avsnittet om ny inntekt for 2025 må byttes ut og forklares før utskrift.";

export function isLaterYearReview(values) {
  try {
    return Number(values.EOyear) > dateParts(values.eDate).year;
  } catch {
    return false;
  }
}

export function createLaterYearReview(values, calculated) {
  const hasEndDate = Boolean(String(values.endDate ?? "").trim());
  const blocks = hasEndDate
    ? createStoppedDuringYearBlocks(values, calculated)
    : createWholeYearBlocks(values, calculated);

  return {
    blocks,
    selectedKeys: hasEndDate
      ? ["laterYearStoppedDuringYear"]
      : ["laterYearWholeYear"],
    warnings: [
      averageGPlaceholderWarning,
      manualSpecificationWarning,
      ...findUnapprovedWarnings(blocks),
    ],
  };
}

function createWholeYearBlocks(values, calculated) {
  return [
    createWholeYearIntro(values, calculated),
    block(
      `Du fikk innvilget omstillingsstønad fra ${formatDate(values.eDate).date}, og har mottatt stønaden gjennom hele ${values.EOyear}. Ved etteroppgjøret skal derfor all pensjonsgivende inntekt du hadde i perioden 1. januar ${values.EOyear} til og med 31. desember ${values.EOyear} inngå i beregningen.`,
    ),
    createExpectedIncomeBlock(values, calculated, false),
    {
      segments: [
        text(
          `Omstillingsstønad er en del av den pensjonsgivende inntekten, men skal ikke være med i beregningen av etteroppgjøret. Alt du har mottatt i omstillingsstønad i år ${values.EOyear} er derfor trukket ut av beregningen. `,
        ),
        instruction(
          "(OBS: Legg til evt. detaljer om andre inntekter som ikke går til fradrag, f.eks: gjenlevendepensjon fra KLP)",
        ),
      ],
    },
    comparisonBlock(),
    createResultBlock(values, calculated, false),
    block(
      "Hvis du mener opplysningene vi har lagt til grunn er feil, eller har opplysninger som kan ha betydning for beregningen, må du sende oss dokumentasjon innen tre uker. Dette kan for eksempel være opplysninger om inntekt som ikke går frem av opplysningene vi har mottatt.",
    ),
    linkBlock(),
  ].filter(Boolean);
}

function createStoppedDuringYearBlocks(values, calculated) {
  return [
    block(
      `Din omstillingsstønad ble opphørt fra ${formatDate(values.endDate).dayAfter}. På bakgrunn av dette er det den faktiske inntekten fra 1. januar ${values.EOyear} til og med ${formatDate(values.endDate).date} som skal sammenlignes med den forventede inntekten som ble lagt til grunn.`,
    ),
    {
      segments: [
        text(
          `For ${values.EOyear} ble det lagt til grunn en forventet pensjonsgivende inntekt på ${formatNumbers(values.originalExpectedIncome)} kroner.`,
        ),
        ...carriedOverSegments(values),
        ...revisionSegments(values, calculated),
      ],
    },
    block(
      `Omstillingsstønaden opphørte fra ${formatDate(values.endDate).dayAfter}. Ved etteroppgjøret for ${values.EOyear} er det kun inntekten i innvilget periode som skal legges til grunn, det vil si inntekten du hadde fra 1. januar ${values.EOyear} til og med ${formatDate(values.endDate).date}.`,
    ),
    createExpectedIncomeBlock(values, calculated, true),
    block(
      `Omstillingsstønad er en del av den pensjonsgivende inntekten, men skal ikke være med i beregningen av etteroppgjøret. Alt du har mottatt i omstillingsstønad i ${values.EOyear} er derfor trukket ut av beregningen.`,
    ),
    comparisonBlock(),
    createResultBlock(values, calculated, true),
    block(
      "Dersom du mener opplysningene vi har lagt til grunn er feil, eller du har opplysninger som kan ha betydning for beregningen, må du sende oss dokumentasjon innen tre uker. Dette kan for eksempel være opplysninger om inntekt som ikke kommer frem av opplysningene vi har mottatt.",
    ),
    linkBlock(),
  ].filter(Boolean);
}

function createWholeYearIntro(values, calculated) {
  const intro =
    calculated.originalExpectedIncome < placeHolderAverageG
      ? `For året ${values.EOyear} ble det lagt til grunn at du ikke hadde inntekt som skulle føre til reduksjon av stønaden. Du har dermed mottatt omstillingsstønad uten fratrekk for inntekt.`
      : `For ${values.EOyear} ble det lagt til grunn en forventet pensjonsgivende inntekt på ${formatNumbers(values.originalExpectedIncome)} kroner.`;

  return {
    segments: [
      text(intro),
      ...carriedOverSegments(values),
      ...revisionSegments(values, calculated),
    ],
  };
}

function createExpectedIncomeBlock(values, calculated, stoppedDuringYear) {
  if (calculated.originalExpectedIncome === 0) {
    return {
      segments: stoppedDuringYear
        ? [
            text("Vi har lagt til grunn at du ikke har hatt noen pensjonsgivende inntekt i "),
            highlighted(`perioden 1. januar ${values.EOyear} til ${formatDate(values.endDate).date}`),
            text("."),
          ]
        : [text(`Vi har lagt til grunn at du ikke har hatt noen pensjonsgivende inntekt i ${values.EOyear}.`)],
    };
  }

  if (calculated.originalExpectedIncome < placeHolderAverageG) {
    return {
      segments: stoppedDuringYear
        ? [
            text("Vi har lagt til grunn at du i "),
            highlighted(`perioden 1. januar ${values.EOyear} til ${formatDate(values.endDate).date}`),
            text(
              ` hadde en inntekt på ${formatNumbers(values.originalExpectedIncome)} kroner. Dette er under et halvt gjennomsnittlig grunnbeløp, det vil si under ${formatNumbers(placeHolderAverageG)} kroner. Inntekt under et halvt gjennomsnittlig grunnbeløp fører ikke til reduksjon av stønaden.`,
            ),
          ]
        : [
            text(
              `Vi har lagt til grunn at du i ${values.EOyear} hadde en inntekt på ${formatNumbers(values.originalExpectedIncome)} kroner. Dette er under et halvt gjennomsnittlig grunnbeløp, det vil si under ${formatNumbers(placeHolderAverageG)} kroner. Inntekt under et halvt gjennomsnittlig grunnbeløp fører ikke til reduksjon av stønaden.`,
            ),
          ],
    };
  }

  return block(
    `Vi har lagt til grunn at du hadde en faktisk pensjonsgivende inntekt på ${formatNumbers(values.actualIncomeInAwardPeriod)} kroner i denne perioden.`,
  );
}

function comparisonBlock() {
  return block(
    "Ved etteroppgjøret sammenligner vi den forventede inntekten som ble lagt til grunn da omstillingsstønaden ble beregnet, med den faktiske pensjonsgivende inntekten du hadde i samme periode. Beløpene rundes ned til nærmeste hele tusen.",
  );
}

function createResultBlock(values, calculated, stoppedDuringYear) {
  if (
    calculated.actualIncomeInAwardPeriod === 0 &&
    calculated.originalExpectedIncome === 0
  ) {
    return {
      segments: stoppedDuringYear
        ? [
            text("Det ble ikke lagt til grunn inntekt ved beregningen av stønaden, og din faktiske inntekt i "),
            highlighted("stønadsperioden"),
            text(` var 0 kroner. Stønaden er derfor riktig utbetalt i ${values.EOyear}.`),
          ]
        : [
            text(
              `Det ble ikke lagt til grunn inntekt ved beregningen av stønaden, og din faktiske inntekt i ${values.EOyear} var 0 kroner. Stønaden er derfor riktig utbetalt i ${values.EOyear}.`,
            ),
          ],
    };
  }

  if (
    calculated.actualIncomeInAwardPeriod < placeHolderAverageG &&
    calculated.originalExpectedIncome < placeHolderAverageG
  ) {
    return {
      segments: stoppedDuringYear
        ? [
            highlighted("Ved beregningen av stønaden ble det lagt til grunn inntekter under et halvt gjennomsnittlig grunnbeløp."),
            text(" Siden den faktiske inntekten din i "),
            highlighted("stønadsperioden"),
            text(
              ` er under et halvt gjennomsnittlig grunnbeløp, er omstillingsstønaden din i ${values.EOyear} riktig utbetalt.`,
            ),
          ]
        : [
            highlighted("Ved beregningen av stønaden ble det lagt til grunn inntekter under et halvt gjennomsnittlig grunnbeløp."),
            text(
              ` Siden den faktiske inntekten din for ${values.EOyear} er under et halvt gjennomsnittlig grunnbeløp, er omstillingsstønaden din i ${values.EOyear} riktig utbetalt.`,
            ),
          ],
    };
  }

  return null;
}

function carriedOverSegments(values) {
  if (!values.carriedOverIncome) return [];

  return [
    highlighted(
      ` Du har ikke opplyst om endret forventet inntekt for ${values.EOyear}. Vi har derfor videreført forventet inntekt som opplyst av deg for ${Number(values.EOyear) - 1}.`,
    ),
  ];
}

function revisionSegments(values, calculated) {
  const revisionText = createRevisionText(values, calculated);
  if (!revisionText) return [];

  if (revisionText.highlightText) {
    const [before, after] = revisionText.text.split(
      revisionText.highlightText,
    );
    return [
      text(` ${before}`),
      highlighted(revisionText.highlightText),
      text(after),
    ];
  }

  return [
    text(` ${revisionText.text}`),
  ];
}

function linkBlock() {
  return block(
    "Du kan lese mer om hvilke inntekter som skal inngå i etteroppgjøret på nav.no/omstillingsstonad#etteroppgjor.",
  );
}

function findUnapprovedWarnings(blocks) {
  return blocks.some((block) =>
    block.segments.some((segment) => segment.highlight === "unapproved"),
  )
    ? [unapprovedCentralTextWarning]
    : [];
}

function block(value) {
  return { segments: [text(value)] };
}

function text(value) {
  return { text: value };
}

function highlighted(value) {
  return { text: value, highlight: "unapproved" };
}

function instruction(value) {
  return { text: value, highlight: "instruction" };
}
