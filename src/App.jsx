import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Printer,
  RotateCcw,
  X,
} from "lucide-react";
import { defaultValues } from "./domain/defaultValues.js";
import { generateLetter } from "./domain/letterRules.js";
import {
  formatDateInput,
  formatNumbers,
  parseAmount,
} from "./domain/format.js";

const storageKey = "eon-draft-v1";

const caseFields = [
  ["EOyear", "EO-år", "number"],
  ["decisionDate", "Vedtaksdato", "text"],
  ["eDate", "Virkningstidspunkt", "text"],
  ["endDate", "Opphørsdato", "text"],
];

const incomeFields = [
  ["originalExpectedIncome", "Forventet årsinntekt", "text"],
  ["incomeBeforeEDate", "Inntekt før innvilgelse", "text"],
  ["incomeAfterEndDate", "Inntekt etter opphør", "text"],
  ["actualIncomeInAwardPeriod", "Faktisk inntekt i periode", "text"],
  ["selfEmployedIncome", "Næringsinntekt", "text"],
];

const revisionFields = [
  ["revisionDate", "Revurderingsdato", "text"],
  ["revisedIncome", "Revidert inntekt", "text"],
];

const optionFields = [
  ["carriedOverIncome", "Overført inntekt fra innvilgelse"],
];

export default function App() {
  const [values, setValues] = useState(() => loadDraft());
  const [copyState, setCopyState] = useState("idle");
  const inputRef = useRef(null);
  const previewRef = useRef(null);
  const checksRef = useRef(null);

  const result = useMemo(() => generateLetter(values), [values]);
  const canCopy = Boolean(result.letterText);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(values));
  }, [values]);

  useEffect(() => {
    function onKeyDown(event) {
      if (event.ctrlKey && event.key === "Enter") {
        event.preventDefault();
        copyLetter();
      }

      if (event.altKey && event.key === "1") {
        event.preventDefault();
        inputRef.current?.querySelector("input")?.focus();
      }

      if (event.altKey && event.key === "2") {
        event.preventDefault();
        previewRef.current?.focus();
      }

      if (event.altKey && event.key === "3") {
        event.preventDefault();
        checksRef.current?.focus();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  function updateField(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function resetDraft() {
    setValues(defaultValues);
    setCopyState("idle");
  }

  function printLetter() {
    if (!canCopy) return;
    window.print();
  }

  async function copyLetter() {
    if (!canCopy) return;

    try {
      await navigator.clipboard.writeText(result.letterText);
      setCopyState("copied");
      window.setTimeout(() => setCopyState("idle"), 1600);
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">EON</span>
          <span className="template">Etteroppgjør</span>
        </div>
        <div className="shortcut-strip" aria-label="Keyboard shortcuts">
          <kbd>Alt+1</kbd> Input
          <kbd>Alt+2</kbd> Forhåndsvisning
          <kbd>Alt+3</kbd> Kontroll
        </div>
        <div className="topbar-actions">
          <button
            className="print-button"
            type="button"
            onClick={printLetter}
            disabled={!canCopy}
          >
            <Printer size={18} aria-hidden="true" />
            Print
          </button>
          <button
            className="copy-button"
            type="button"
            onClick={copyLetter}
            disabled={!canCopy}
          >
            <Copy size={18} aria-hidden="true" />
            {copyState === "copied" ? "Kopiert" : "Kopier tekst"}
            <kbd>Ctrl+Enter</kbd>
          </button>
        </div>
      </header>

      <section className="workspace">
        <aside className="input-panel" ref={inputRef} aria-label="Input">
          <PanelHeader title="Vedtak" />
          <FieldGrid
            fields={caseFields}
            values={values}
            onChange={updateField}
          />

          <PanelHeader title="Inntekt" />
          <FieldGrid
            fields={incomeFields}
            values={values}
            onChange={updateField}
            amountFields
          />

          <PanelHeader title="Revurdering" />
          <FieldGrid
            fields={revisionFields}
            values={values}
            onChange={updateField}
            amountFields={["revisedIncome"]}
          />

          <PanelHeader title="Options" />
          <OptionGrid
            fields={optionFields}
            values={values}
            onChange={updateField}
          />

          <div className="actions-row">
            <button type="button" onClick={resetDraft}>
              <RotateCcw size={16} aria-hidden="true" />
              Reset
            </button>
          </div>
        </aside>

        <section className="preview-panel">
          <div className="panel-title-row">
            <h1>Forhåndsvisning</h1>
            <span className={result.checks.ready ? "status ok" : "status warn"}>
              {result.checks.ready ? "Klar" : "Har mangler"}
            </span>
          </div>
          <div
            className="letter-preview"
            ref={previewRef}
            tabIndex={-1}
            aria-label="Generated letter text"
          >
            <LetterPreview result={result} />
          </div>
          <div className="preview-footer">
            <span>{wordCount(result.letterText)} words</span>
            <span>Parts: {result.selectedParts.join(", ") || "-"}</span>
          </div>
        </section>

        <aside
          className="control-panel"
          ref={checksRef}
          tabIndex={-1}
          aria-label="Checks and calculated values"
        >
          <CalculatedPanel rows={result.checks.summary} />
          <ChecksPanel checks={result.checks} />
        </aside>
      </section>

      <footer className="bottombar">
        <span>
          Status:{" "}
          <strong className={result.checks.ready ? "text-ok" : "text-warn"}>
            {result.checks.ready ? "Klar" : "Needs review"}
          </strong>
        </span>
        <span>Draft saved locally</span>
        <span>v0.1.0</span>
      </footer>
    </main>
  );
}

function PanelHeader({ title }) {
  return <h2 className="section-heading">{title}</h2>;
}

function FieldGrid({ fields, values, onChange, amountFields = false }) {
  const amountSet = Array.isArray(amountFields)
    ? new Set(amountFields)
    : amountFields
      ? new Set(fields.map(([field]) => field))
      : new Set();

  function onBlur(field) {
    if (field.toLowerCase().includes("date") || field === "eDate") {
      onChange(field, formatDateInput(values[field]));
    }

    if (amountSet.has(field)) {
      onChange(field, formatNumbers(parseAmount(values[field])));
    }
  }

  return (
    <div className="field-grid">
      {fields.map(([field, label, type]) => (
        <label className="field-row" key={field}>
          <span>{label}</span>
          <input
            type={type}
            value={values[field]}
            onChange={(event) => onChange(field, event.target.value)}
            onBlur={() => onBlur(field)}
          />
        </label>
      ))}
    </div>
  );
}

function OptionGrid({ fields, values, onChange }) {
  return (
    <div className="field-grid">
      {fields.map(([field, label]) => (
        <label className="field-row checkbox-row" key={field}>
          <span>{label}</span>
          <input
            type="checkbox"
            checked={Boolean(values[field])}
            onChange={(event) => onChange(field, event.target.checked)}
          />
        </label>
      ))}
    </div>
  );
}

function LetterPreview({ result }) {
  if (!result.letterText) {
    return (
      <p className="placeholder-text">
        Fyll inn obligatoriske felt for å generere tekst.
      </p>
    );
  }

  return result.letterBlocks.map((block, blockIndex) => (
    <p key={blockIndex}>
      {block.segments.map((segment, segmentIndex) => (
        <span
          className={
            segment.highlight ? `highlight-${segment.highlight}` : undefined
          }
          key={segmentIndex}
        >
          {segment.text}
        </span>
      ))}
    </p>
  ));
}

function CalculatedPanel({ rows }) {
  return (
    <section className="side-section calculated-section">
      <div className="panel-title-row compact">
        <h2>Beregning</h2>
      </div>
      <dl className="value-list">
        {rows.length > 0 ? (
          rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))
        ) : (
          <p className="muted">Avventer gyldig dato.</p>
        )}
      </dl>
    </section>
  );
}

function ChecksPanel({ checks }) {
  return (
    <section className="side-section">
      <div className="panel-title-row compact">
        <h2>Checks</h2>
        <span className={checks.ready ? "status ok" : "status warn"}>
          {checks.ready ? "Ready" : "Review"}
        </span>
      </div>

      <ul className="check-list">
        {checks.fieldChecks.map((check) => (
          <li key={check.label}>
            {check.ok ? (
              <Check size={15} aria-hidden="true" />
            ) : (
              <X size={15} aria-hidden="true" />
            )}
            <span>
              {check.label}
              {check.optional ? " (optional)" : ""}
            </span>
          </li>
        ))}
      </ul>

      {checks.errors.length > 0 && (
        <MessageList tone="error" title="Blocking" items={checks.errors} />
      )}

      {checks.warnings.length > 0 && (
        <MessageList tone="warning" title="Warnings" items={checks.warnings} />
      )}
    </section>
  );
}

function MessageList({ tone, title, items }) {
  return (
    <div className={`message-list ${tone}`}>
      <h3>
        <AlertTriangle size={15} aria-hidden="true" />
        {title}
      </h3>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function wordCount(text) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function loadDraft() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return { ...defaultValues, ...saved };
  } catch {
    return defaultValues;
  }
}
