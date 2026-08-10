import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  RotateCcw,
  X,
} from "lucide-react";
import { defaultValues } from "./domain/defaultValues.js";
import {
  hasNonDefaultFormValues,
  migrateRevisionDateField,
  resetFormForEOYear,
} from "./domain/formState.js";
import { generateLetter } from "./domain/letterRules.js";
import {
  endsBeforeYearEnd,
  startsAfterYearStart,
} from "./domain/calculations.js";
import { Tooltip } from "./components/Tooltip.jsx";
import {
  copyLetterForGjenny,
  writeGjennySelectionToClipboard,
} from "./gjennyClipboard.js";
import {
  formatDateInput,
  formatDateInputAtOrAfter,
  formatNumbers,
  isNegativeAmountInput,
  parseAmount,
} from "./domain/format.js";

const storageKey = "eon-draft-v1";
const showFieldChecks = false;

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
  [
    "actualIncomeInAwardPeriod",
    "Faktisk inntekt i innvilget periode",
    "text",
  ],
  ["selfEmployedIncome", "Næringsinntekt", "text"],
];

const revisionFields = [
  ["revisionDecisionDate", "Vedtaksdato", "text"],
  ["revisionEffectiveDate", "Virkningstidspunkt", "text"],
  ["revisedIncome", "Revidert inntekt", "text"],
];

const optionFields = [
  ["carriedOverIncome", "Overført inntekt fra foregående år"],
];

const incomeFieldHelpTexts = {
  selfEmployedIncome:
    "Næringsinntekt er en del av faktisk inntekt, ikke et tillegg.",
};

export default function App() {
  const [values, setValues] = useState(() => loadDraft());
  const [copyState, setCopyState] = useState("idle");
  const [pendingEOYearChange, setPendingEOYearChange] = useState(null);
  const committedEOYearRef = useRef(values.EOyear);
  const cancelEOYearButtonRef = useRef(null);
  const caseRef = useRef(null);
  const incomeRef = useRef(null);
  const revisionRef = useRef(null);

  const result = useMemo(() => generateLetter(values), [values]);
  const canCopy = Boolean(result.letterText);
  const revisionDecisionDateMissing = Boolean(
    String(values.revisionEffectiveDate).trim() &&
      String(values.revisedIncome).trim() &&
      !String(values.revisionDecisionDate).trim(),
  );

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
        focusEOYear();
      }

      if (event.altKey && event.key === "2") {
        event.preventDefault();
        incomeRef.current?.querySelector('input:not([type="checkbox"])')?.focus();
      }

      if (event.altKey && event.key === "3") {
        event.preventDefault();
        revisionRef.current?.querySelector("input")?.focus();
      }

      if (event.altKey && event.key === "0") {
        event.preventDefault();
        resetDraft();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  useEffect(() => {
    if (!pendingEOYearChange) return undefined;

    cancelEOYearButtonRef.current?.focus();

    function onModalKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        cancelEOYearChange();
      }
    }

    window.addEventListener("keydown", onModalKeyDown);
    return () => window.removeEventListener("keydown", onModalKeyDown);
  }, [pendingEOYearChange]);

  function updateField(field, value) {
    setValues((current) => ({
      ...current,
      [field]: value,
      ...(field === "incomeAfterEndDate"
        ? {
            incomeAfterEndDateBasis: current.endDate,
            incomeAfterEndDateNeedsReview: false,
          }
        : {}),
    }));
  }

  function commitField(field, value) {
    if (field === "EOyear") {
      const previousEOYear = committedEOYearRef.current;
      setValues((current) => ({ ...current, EOyear: value }));

      if (value === previousEOYear) return;

      if (hasNonDefaultFormValues(values, defaultValues)) {
        setPendingEOYearChange({
          newEOYear: value,
          previousEOYear,
        });
      } else {
        committedEOYearRef.current = value;
      }
      return;
    }

    if (field === "eDate") {
      setValues((current) => {
        const nextValues = { ...current, [field]: value };
        return canEnterIncomeBefore(nextValues)
          ? nextValues
          : { ...nextValues, incomeBeforeEDate: "0" };
      });
      return;
    }

    if (field !== "endDate") {
      updateField(field, value);
      return;
    }

    setValues((current) => {
      if (!String(value ?? "").trim()) {
        return {
          ...current,
          endDate: "",
          incomeAfterEndDate: "0",
          incomeAfterEndDateBasis: "",
          incomeAfterEndDateNeedsReview: false,
        };
      }

      const previousBasis = current.incomeAfterEndDateBasis;
      return {
        ...current,
        endDate: value,
        incomeAfterEndDateBasis: previousBasis || value,
        incomeAfterEndDateNeedsReview:
          Boolean(previousBasis) && previousBasis !== value,
      };
    });
  }

  function resetDraft() {
    setValues(defaultValues);
    committedEOYearRef.current = defaultValues.EOyear;
    setPendingEOYearChange(null);
    setCopyState("idle");
    requestAnimationFrame(focusEOYear);
  }

  function focusEOYear() {
    caseRef.current?.querySelector("input")?.focus();
  }

  function cancelEOYearChange() {
    if (!pendingEOYearChange) return;

    setValues((current) => ({
      ...current,
      EOyear: pendingEOYearChange.previousEOYear,
    }));
    committedEOYearRef.current = pendingEOYearChange.previousEOYear;
    setPendingEOYearChange(null);
  }

  function confirmEOYearChange() {
    if (!pendingEOYearChange) return;

    setValues(
      resetFormForEOYear(defaultValues, pendingEOYearChange.newEOYear),
    );
    committedEOYearRef.current = pendingEOYearChange.newEOYear;
    setPendingEOYearChange(null);
    setCopyState("idle");
  }

  function removeRevision() {
    setValues((current) => ({
      ...current,
      revisedIncome: "",
      revisionDecisionDate: "",
      revisionEffectiveDate: "",
    }));
  }

  async function copyLetter() {
    if (!canCopy) return;

    try {
      const copyFormat = await copyLetterForGjenny(
        result.letterBlocks,
        result.letterText,
      );
      setCopyState(copyFormat === "plain" ? "plain" : "copied");
      window.setTimeout(() => setCopyState("idle"), 1600);
    } catch {
      setCopyState("failed");
    }
  }

  function copyPreviewSelection(event) {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      return;
    }

    const preview = event.currentTarget;
    const range = selection.getRangeAt(0);
    if (
      !preview.contains(range.startContainer) ||
      !preview.contains(range.endContainer)
    ) {
      return;
    }

    const startRange = document.createRange();
    startRange.selectNodeContents(preview);
    startRange.setEnd(range.startContainer, range.startOffset);

    const endRange = document.createRange();
    endRange.selectNodeContents(preview);
    endRange.setEnd(range.endContainer, range.endOffset);

    const copied = writeGjennySelectionToClipboard(
      event.clipboardData,
      result.letterBlocks,
      startRange.toString().length,
      endRange.toString().length,
    );

    if (copied) event.preventDefault();
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">EON</span>
          <span className="template">Etteroppgjør</span>
        </div>
        <div className="shortcut-strip" aria-label="Keyboard shortcuts">
          <kbd>Alt+1</kbd> Vedtak
          <kbd>Alt+2</kbd> Inntekt
          <kbd>Alt+3</kbd> Revurdering
        </div>
        <div className="topbar-actions">
          <button
            className="copy-button"
            type="button"
            onClick={copyLetter}
            disabled={!canCopy}
          >
            <Copy size={18} aria-hidden="true" />
            {copyState === "copied"
              ? "Kopiert"
              : copyState === "plain"
                ? "Kopiert uten markering"
                : copyState === "failed"
                  ? "Kopiering feilet"
                  : "Kopier tekst"}
            <kbd>Ctrl+Enter</kbd>
          </button>
        </div>
      </header>

      <section className="workspace">
        <aside className="input-panel" aria-label="Input">
          <section ref={caseRef}>
            <PanelHeader title="Vedtak" />
            <FieldGrid
              fields={caseFields}
              values={values}
              onChange={updateField}
              onCommit={commitField}
            />
          </section>

          <section ref={incomeRef}>
            <PanelHeader title="Inntekt" />
            <FieldGrid
              fields={incomeFields}
              values={values}
              onChange={updateField}
              onCommit={commitField}
              amountFields
              options={Number(values.EOyear) !== 2024 ? optionFields : []}
              disabledFields={[
                ...(!canEnterIncomeBefore(values)
                  ? ["incomeBeforeEDate"]
                  : []),
                ...(!canEnterIncomeAfter(values)
                  ? ["incomeAfterEndDate"]
                  : []),
              ]}
              errorFields={
                values.incomeAfterEndDateNeedsReview
                  ? ["incomeAfterEndDate"]
                  : []
              }
              helpTexts={incomeFieldHelpTexts}
            />
          </section>

          <section ref={revisionRef}>
            <PanelHeader
              action={
                <button
                  className="section-heading-action"
                  disabled={
                    !String(values.revisionDecisionDate).trim() &&
                    !String(values.revisionEffectiveDate).trim() &&
                    !String(values.revisedIncome).trim()
                  }
                  onClick={removeRevision}
                  tabIndex={-1}
                  type="button"
                >
                  Fjern revurdering
                </button>
              }
              title="Revurdering"
              helpText="Fyll kun ut dersom forventet inntekt er revurdert i løpet av etteroppgjørsåret"
            />
            <FieldGrid
              fields={revisionFields}
              values={values}
              onChange={updateField}
              onCommit={commitField}
              amountFields={["revisedIncome"]}
              warningFields={
                revisionDecisionDateMissing
                  ? ["revisionDecisionDate"]
                  : []
              }
            />
          </section>

          <div className="actions-row">
            <button type="button" onClick={resetDraft}>
              <RotateCcw size={16} aria-hidden="true" />
              Reset
              <kbd>Alt+0</kbd>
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
            tabIndex={-1}
            aria-label="Generated letter text"
            onCopy={copyPreviewSelection}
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
          tabIndex={-1}
          aria-label="Calculated values and issues"
        >
          <CalculatedPanel rows={result.checks.summary} />
          <IssuesPanel checks={result.checks} />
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

      {pendingEOYearChange && (
        <EOYearChangeModal
          cancelButtonRef={cancelEOYearButtonRef}
          onCancel={cancelEOYearChange}
          onConfirm={confirmEOYearChange}
        />
      )}
    </main>
  );
}

function PanelHeader({ action, title, helpText }) {
  return (
    <h2 className="section-heading">
      {title}
      {helpText && (
        <Tooltip content={helpText} triggerLabel={`Hjelp for ${title}`} />
      )}
      {action && <span className="section-heading-actions">{action}</span>}
    </h2>
  );
}

function FieldGrid({
  fields,
  values,
  onChange,
  onCommit = onChange,
  amountFields = false,
  options = [],
  disabledFields = [],
  errorFields = [],
  warningFields = [],
  helpTexts = {},
}) {
  const amountSet = Array.isArray(amountFields)
    ? new Set(amountFields)
    : amountFields
      ? new Set(fields.map(([field]) => field))
      : new Set();

  function onBlur(field) {
    let nextValue = values[field];

    if (field === "EOyear") {
      const year = Number.parseInt(values[field], 10);
      if (Number.isFinite(year)) {
        nextValue = String(Math.max(2024, year));
      }
    } else if (field === "eDate") {
      nextValue = formatDateInputAtOrAfter(values[field], "01012024");
    } else if (field.toLowerCase().includes("date")) {
      nextValue = formatDateInput(values[field]);
    }

    if (amountSet.has(field)) {
      nextValue = formatNumbers(parseAmount(values[field]));
    }

    onCommit(field, nextValue);
  }

  function onFocus(field, event) {
    const value = String(values[field] ?? "").trim();
    if (amountSet.has(field) && value && parseAmount(value) === 0) {
      event.currentTarget.select();
    }
  }

  return (
    <div className="field-grid">
      {options.map(([field, label]) => (
        <label className="field-row checkbox-row compact-option" key={field}>
          <span className="field-label">{label}</span>
          <input
            type="checkbox"
            checked={Boolean(values[field])}
            onChange={(event) => onChange(field, event.target.checked)}
          />
        </label>
      ))}
      {fields.map(([field, label, type]) => {
        const disabled = disabledFields.includes(field);
        const hasError = errorFields.includes(field);
        const hasWarning = warningFields.includes(field);

        return (
          <label
            className={`field-row${disabled ? " disabled-row" : ""}${hasWarning ? " warning-row" : ""}${hasError ? " error-row" : ""}`}
            key={field}
          >
            <span className="field-label">
              {label}
              {helpTexts[field] && (
                <Tooltip
                  content={helpTexts[field]}
                  triggerLabel={`Hjelp for ${label}`}
                />
              )}
            </span>
            <input
              aria-invalid={hasError || undefined}
              disabled={disabled}
              inputMode={amountSet.has(field) ? "decimal" : undefined}
              type={type}
              min={field === "EOyear" ? 2024 : undefined}
              value={values[field]}
              onChange={(event) => {
                const nextValue = event.target.value;
                if (
                  amountSet.has(field) &&
                  isNegativeAmountInput(nextValue)
                ) {
                  return;
                }
                onChange(field, nextValue);
              }}
              onBlur={() => onBlur(field)}
              onFocus={(event) => onFocus(field, event)}
            />
          </label>
        );
      })}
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
          rows.map(([label, value, helpText]) => (
            <div key={label}>
              <dt className="calculated-label">
                {label}
                {helpText && (
                  <Tooltip
                    content={helpText}
                    triggerLabel={`Beregning for ${label}`}
                  />
                )}
              </dt>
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

function IssuesPanel({ checks }) {
  if (
    !showFieldChecks &&
    checks.errors.length === 0 &&
    checks.warnings.length === 0
  ) {
    return null;
  }

  return (
    <section className="side-section issues-panel">
      {showFieldChecks && (
        <>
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
                  <Check
                    className="check-icon ok"
                    size={15}
                    aria-hidden="true"
                  />
                ) : (
                  <X
                    className="check-icon error"
                    size={15}
                    aria-hidden="true"
                  />
                )}
                <span>
                  {check.label}
                  {check.optional ? " (optional)" : ""}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {checks.errors.length > 0 && (
        <MessageList tone="error" title="Blocking" items={checks.errors} />
      )}

      {checks.warnings.length > 0 && (
        <MessageList
          tone="warning"
          title="Advarsler"
          items={checks.warnings}
        />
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

function EOYearChangeModal({ cancelButtonRef, onCancel, onConfirm }) {
  return (
    <div className="modal-backdrop">
      <section
        aria-describedby="eoyear-change-description"
        aria-labelledby="eoyear-change-title"
        aria-modal="true"
        className="confirmation-modal"
        role="alertdialog"
      >
        <div className="confirmation-modal-heading">
          <AlertTriangle size={19} aria-hidden="true" />
          <h2 id="eoyear-change-title">Endre etteroppgjørsår?</h2>
        </div>
        <p id="eoyear-change-description">
          Du har endret etteroppgjørsåret. Dette kan påvirke beregningen.
          Bekreft at du vil nullstille skjemaet
        </p>
        <div className="confirmation-modal-actions">
          <button onClick={onCancel} ref={cancelButtonRef} type="button">
            Angre
          </button>
          <button
            className="confirmation-modal-confirm"
            onClick={onConfirm}
            type="button"
          >
            Bekreft
          </button>
        </div>
      </section>
    </div>
  );
}

function wordCount(text) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function loadDraft() {
  try {
    const saved = migrateRevisionDateField(
      JSON.parse(localStorage.getItem(storageKey)),
    );
    const draft = { ...defaultValues, ...saved };

    if (
      saved &&
      !("incomeAfterEndDateBasis" in saved) &&
      String(saved.endDate ?? "").trim()
    ) {
      draft.incomeAfterEndDateBasis = formatDateInput(saved.endDate);
    }

    if (!canEnterIncomeBefore(draft)) {
      draft.incomeBeforeEDate = "0";
    }

    return draft;
  } catch {
    return defaultValues;
  }
}

function canEnterIncomeBefore(values) {
  try {
    return startsAfterYearStart(values.EOyear, values.eDate);
  } catch {
    return false;
  }
}

function canEnterIncomeAfter(values) {
  try {
    return endsBeforeYearEnd(values.EOyear, values.endDate);
  } catch {
    return false;
  }
}
