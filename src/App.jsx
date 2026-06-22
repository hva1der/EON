import { useState } from "react";
import { formatNumbers, formatDate, findAwardLength } from "./utilities.js";
import "./App.css";

export default function App() {
  const [values, setValues] = useState({
    EOyear: 2025,
    decisionDate: "160625",
    eDate: "010525",
    endDate: "311025",
    originalExpectedIncome: 100000.33,
    incomeBeforeEDate: 50000,
    incomeAfterEndDate: 5000,
    selfEmployedIncome: 11000,
    actualIncomeInAwardPeriod: 73000,
  });

  function updateField(field, value) {
    setValues((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  const awardLength = findAwardLength(values.eDate, values.endDate);

  const selfEmployedIncomeInAwardPeriod =
    (Number(values.selfEmployedIncome) / 12) * awardLength;

  const originalIncomeDeduction =
    Number(values.originalExpectedIncome) - Number(values.incomeBeforeEDate);

  const intro = `Fratrekket er den delen av inntekten din som ikke tas med når vi beregner omstillingsstønaden i etteroppgjørsåret. Ved innvilgelse av omstillingsstønaden ble det lagt til grunn en forventet brutto årsinntekt på ${formatNumbers(values.originalExpectedIncome)} kroner for hele ${values.EOyear}.`;

  const section1 = `Du har hatt omstillingsstønad i deler av ${values.EOyear}. Det vil si at vi trekker fra inntekt som du hadde før du fikk innvilget stønaden. Vi har trukket fra ${formatNumbers(values.incomeBeforeEDate)} kroner for perioden 1. januar ${values.EOyear} til ${formatDate(values.eDate).dayBefore}, ettersom du ble innvilget stønad fra ${formatDate(values.eDate).date}.`;

  const section2 = `Etter fratrekk for inntekt opptjent før innvilgelse, er stønaden beregnet etter en forventet inntekt på ${formatNumbers(originalIncomeDeduction)} kroner fra ${formatDate(values.eDate).date} til ${formatDate(values.endDate).date}. Din faktiske inntekt i innvilget periode har vært ${formatNumbers(values.actualIncomeInAwardPeriod)} kroner. ${
    Number(values.selfEmployedIncome)
      ? `Total næringsinntekt i ${values.EOyear} viser ${formatNumbers(values.selfEmployedIncome)} kroner. Vi har derfor lagt til grunn ${formatNumbers(selfEmployedIncomeInAwardPeriod)} kroner i næringsinntekt for innvilget periode.`
      : ""
  }`;

  const section3 = `Hvis du har hatt andre inntekter eller at opplysningene våre er feil, må du sende oss dokumentasjon på dette. Du kan lese mer om hvilke inntekter som skal være med i beregningen på nav.no/omstillingsstonad#etteroppgjor.`;

  const resultText = `${intro}

${section1}

${section2}

${section3}`;

  return (
    <main className="app">
      <section className="panel inputs">
        <h2>Variables</h2>

        {Object.entries(values).map(([key, value]) => (
          <label key={key}>
            {key}
            <input
              value={value}
              onChange={(e) => updateField(key, e.target.value)}
            />
          </label>
        ))}
      </section>

      <section className="panel output">
        <h2>Resulting text</h2>
        <pre>{resultText}</pre>
      </section>
    </main>
  );
}
