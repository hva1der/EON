# EO 2025 tekster - senere års etteroppgjør

Text in `[]` square brackets are variables.

Text in `{}` squiggly brackets are comments/instructions for development.

Text between asterisks `*` are conditional texts, only included if the condition cited in the comment is true.

## Notes for development

These texts will only be used where `[EOyear]` is greater than the year of `[eDate]`. In that case, none of the existing texts should be used.

Add a tick box for whether we carried over the `[originalExpectedIncome]` from the `[decisionDate]`, or if the claimant provided it later. It should be called `Overført inntekt fra innvilgelse`. It should be ticked by default. Use a boolean variable called `[carriedOverIncome]`.

Introduce a new variable: `[placeHolderAverageG] = 68 275`.

{`[placeHolderAverageG]` is a placeholder value. Highlight that with a warning in the frontend. The correct value will be added later.}

Where the text says `opphørt fra`, use the day after `[endDate]`, i.e. `{formatDate(values.endDate).dayAfter}`. `[endDate]` is always the last day of a month.

Where the text says `[the year of eDate]`, derive the year from `[eDate]` in `yyyy` format.

Where a text uses `[decisionDate]` for the carried-over-income sentence, use `[revisionDate]` instead if it exists. In other words: `revisionDate ? revisionDate : decisionDate`.

If `[carriedOverIncome] === false`, leave the carried-over-income sentence blank.

The correct link is `nav.no/omstillingsstonad#etteroppgjor`.

Some text is not approved centrally yet. If selected, it must trigger a non-blocking warning. If printed/rendered, the relevant word or sentence must be highlighted in red. Plain-text copy will not preserve red highlighting.

Add a non-blocking warning for the manual note about specifying/explaining where relevant if a text block with that element is printed.

## Dersom stønaden er innvilget i hele år 2025

{Use this text if there is no `[endDate]`.}

Ved innvilgelse av omstillingsstønad ble det lagt til grunn en forventet pensjonsgivende inntekt på [originalExpectedIncome] kroner for [the year of eDate]. {If `[originalExpectedIncome]` is less than `[placeHolderAverageG]`, use this text instead of the previous sentence: "For året [EOyear] ble det lagt til grunn at du ikke hadde inntekt som skulle føre til reduksjon av stønaden. Du har dermed mottatt omstillingsstønad uten fratrekk for inntekt."} *Denne inntekten er videreført fra [the year of eDate], se vedtak av [decisionDate].*

{Include the carried-over-income sentence only if `[carriedOverIncome] === true`. If `[revisionDate]` exists, use `[revisionDate]` instead of `[decisionDate]` in that sentence.}

{OBS. Hvis det er lagt inn ny inntekt for 2025, bytt ut dette avsnittet og forklar. Add a non-blocking warning to remind the user to specify/explain if needed when this text block is printed.}

Du fikk innvilget omstillingsstønad fra [eDate], og har mottatt stønaden gjennom hele [EOyear]. Ved etteroppgjøret skal derfor all pensjonsgivende inntekt du hadde i perioden 1. januar [EOyear] til og med 31. desember [EOyear] inngå i beregningen.

{Next follows 1 of 3 conditional statements.}

IF `[originalExpectedIncome] === 0`:

> Vi har lagt til grunn at du ikke har hatt noen pensjonsgivende inntekt i [EOyear].

ELSE IF `[originalExpectedIncome] < [placeHolderAverageG]`:

> Vi har lagt til grunn at du i [EOyear] hadde en inntekt på [originalExpectedIncome] kroner. Dette er under et halvt gjennomsnittlig grunnbeløp, det vil si under [placeHolderAverageG] kroner. Inntekt under et halvt gjennomsnittlig grunnbeløp fører ikke til reduksjon av stønaden.

ELSE:

> Vi har lagt til grunn at du hadde en faktisk pensjonsgivende inntekt på [actualIncomeInAwardPeriod] kroner i denne perioden.

Omstillingsstønad er en del av den pensjonsgivende inntekten, men skal ikke være med i beregningen av etteroppgjøret. Alt du har mottatt i omstillingsstønad i år [EOyear] er derfor trukket ut av beregningen. (OBS: Legg til evt. detaljer om andre inntekter som ikke går til fradrag, f.eks: gjenlevendepensjon fra KLP)

Ved etteroppgjøret sammenligner vi den forventede inntekten som ble lagt til grunn da omstillingsstønaden ble beregnet, med den faktiske pensjonsgivende inntekten du hadde i samme periode. Beløpene rundes ned til nærmeste hele tusen.

{Next follows 1 of 3 conditional statements.}

IF `[actualIncomeInAwardPeriod] === 0 AND [originalExpectedIncome] === 0`:

> Det ble ikke lagt til grunn inntekt ved beregningen av stønaden, og din faktiske inntekt i [EOyear] var 0 kroner. Stønaden er derfor riktig utbetalt i [EOyear].

ELSE IF `[actualIncomeInAwardPeriod] < [placeHolderAverageG] AND [originalExpectedIncome] < [placeHolderAverageG]`:

> Ved beregningen av stønaden ble det lagt til grunn inntekter under et halvt gjennomsnittlig grunnbeløp. Siden den faktiske inntekten din for [EOyear] er under et halvt gjennomsnittlig grunnbeløp, er omstillingsstønaden din i [EOyear] riktig utbetalt.

{The sentence "Ved beregningen av stønaden ble det lagt til grunn inntekter under et halvt gjennomsnittlig grunnbeløp" is not approved centrally. If this branch is selected, trigger a non-blocking warning. If printed/rendered, highlight that sentence in red.}

ELSE:

> 

Hvis du mener opplysningene vi har lagt til grunn er feil, eller har opplysninger som kan ha betydning for beregningen, må du sende oss dokumentasjon innen tre uker. Dette kan for eksempel være opplysninger om inntekt som ikke går frem av opplysningene vi har mottatt.

Du kan lese mer om hvilke inntekter som skal inngå i etteroppgjøret på nav.no/omstillingsstonad#etteroppgjor.

## Dersom stønaden er opphørt i løpet av året

{Use this text instead of the above if there is an `[endDate]`.}

Din omstillingsstønad ble opphørt fra [day after endDate]. På bakgrunn av dette er det den faktiske inntekten fra 1. januar [EOyear] til og med [endDate] som skal sammenlignes med den forventede inntekten som ble lagt til grunn.

For [EOyear] ble det lagt til grunn en forventet pensjonsgivende inntekt på [originalExpectedIncome] kroner. *Denne inntekten er videreført fra [the year of eDate], se vedtak av [decisionDate].*

{Include the carried-over-income sentence only if `[carriedOverIncome] === true`. If `[revisionDate]` exists, use `[revisionDate]` instead of `[decisionDate]` in that sentence.}

Omstillingsstønaden opphørte fra [day after endDate]. Ved etteroppgjøret for [EOyear] er det kun inntekten i innvilget periode som skal legges til grunn, det vil si inntekten du hadde fra 1. januar [EOyear] til og med [endDate].

{Next follows 1 of 3 conditional statements.}

IF `[originalExpectedIncome] === 0`:

> Vi har lagt til grunn at du ikke har hatt noen pensjonsgivende inntekt i perioden 1. januar [EOyear] til [endDate].

{The phrase "perioden 1. januar [EOyear] til [endDate]" is not approved centrally. If this branch is selected, trigger a non-blocking warning. If printed/rendered, highlight the phrase in red.}

ELSE IF `[originalExpectedIncome] < [placeHolderAverageG]`:

> Vi har lagt til grunn at du i perioden 1. januar [EOyear] til [endDate] hadde en inntekt på [originalExpectedIncome] kroner. Dette er under et halvt gjennomsnittlig grunnbeløp, det vil si under [placeHolderAverageG] kroner. Inntekt under et halvt gjennomsnittlig grunnbeløp fører ikke til reduksjon av stønaden.

{The phrase "perioden 1. januar [EOyear] til [endDate]" is not approved centrally. If this branch is selected, trigger a non-blocking warning. If printed/rendered, highlight the phrase in red.}

ELSE:

> Vi har lagt til grunn at du hadde en faktisk pensjonsgivende inntekt på [actualIncomeInAwardPeriod] kroner i denne perioden.

Omstillingsstønad er en del av den pensjonsgivende inntekten, men skal ikke være med i beregningen av etteroppgjøret. Alt du har mottatt i omstillingsstønad i [EOyear] er derfor trukket ut av beregningen.

Ved etteroppgjøret sammenligner vi den forventede inntekten som ble lagt til grunn da omstillingsstønaden ble beregnet, med den faktiske pensjonsgivende inntekten du hadde i samme periode. Beløpene rundes ned til nærmeste hele tusen.

{Next follows 1 of 3 conditional statements.}

IF `[actualIncomeInAwardPeriod] === 0 AND [originalExpectedIncome] === 0`:

> Det ble ikke lagt til grunn inntekt ved beregningen av stønaden, og din faktiske inntekt i stønadsperioden var 0 kroner. Stønaden er derfor riktig utbetalt i [EOyear].

{The word "stønadsperioden" is not approved centrally. If this branch is selected, trigger a non-blocking warning. If printed/rendered, highlight the word in red.}

ELSE IF `[actualIncomeInAwardPeriod] < [placeHolderAverageG] AND [originalExpectedIncome] < [placeHolderAverageG]`:

> Ved beregningen av stønaden ble det lagt til grunn inntekter under et halvt gjennomsnittlig grunnbeløp. Siden den faktiske inntekten din i stønadsperioden er under et halvt gjennomsnittlig grunnbeløp, er omstillingsstønaden din i [EOyear] riktig utbetalt.

{The sentence "Ved beregningen av stønaden ble det lagt til grunn inntekter under et halvt gjennomsnittlig grunnbeløp" and the word "stønadsperioden" are not approved centrally. If this branch is selected, trigger a non-blocking warning. If printed/rendered, highlight that sentence and word in red.}

ELSE:

> 

Dersom du mener opplysningene vi har lagt til grunn er feil, eller du har opplysninger som kan ha betydning for beregningen, må du sende oss dokumentasjon innen tre uker. Dette kan for eksempel være opplysninger om inntekt som ikke kommer frem av opplysningene vi har mottatt.

Du kan lese mer om hvilke inntekter som skal inngå i etteroppgjøret på nav.no/omstillingsstonad#etteroppgjor.
