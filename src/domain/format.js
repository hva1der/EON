export function normalizeDateInput(value) {
  const input = String(value ?? "").trim();
  const separatedDate = input.match(
    /^(\d{1,2})[./-](\d{1,2})[./-](\d{2}|\d{4})$/,
  );

  if (separatedDate) {
    const [, day, month, year] = separatedDate;
    return `${day.padStart(2, "0")}${month.padStart(2, "0")}${year}`;
  }

  return input.replace(/[./\-\s]/g, "");
}

export function parseNorwegianDate(value) {
  const cleaned = normalizeDateInput(value);

  if (!/^\d{6}(\d{2})?$/.test(cleaned)) {
    throw new Error("Invalid date format");
  }

  const day = Number.parseInt(cleaned.slice(0, 2), 10);
  const month = Number.parseInt(cleaned.slice(2, 4), 10) - 1;
  const year =
    cleaned.length === 6
      ? shortYearToFullYear(Number.parseInt(cleaned.slice(4, 6), 10))
      : Number.parseInt(cleaned.slice(4, 8), 10);

  const date = new Date(year, month, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    throw new Error("Invalid date");
  }

  return date;
}

function shortYearToFullYear(year) {
  return year >= 50 ? 1900 + year : 2000 + year;
}

export function formatDate(value) {
  const date = parseNorwegianDate(value);
  const previousDate = new Date(date);
  const subsequentDate = new Date(date);
  previousDate.setDate(date.getDate() - 1);
  subsequentDate.setDate(date.getDate() + 1);

  const formatter = (dateValue) =>
    new Intl.DateTimeFormat("nb-NO", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(dateValue);

  return {
    date: formatter(date),
    dayBefore: formatter(previousDate),
    dayAfter: formatter(subsequentDate),
  };
}

export function formatDateInput(value) {
  if (!String(value ?? "").trim()) return "";

  try {
    const date = parseNorwegianDate(value);
    return [
      String(date.getDate()).padStart(2, "0"),
      String(date.getMonth() + 1).padStart(2, "0"),
      date.getFullYear(),
    ].join(".");
  } catch {
    return value;
  }
}

export function formatDateInputAtOrAfter(value, minimumValue) {
  if (!String(value ?? "").trim()) return "";

  try {
    const date = parseNorwegianDate(value);
    const minimumDate = parseNorwegianDate(minimumValue);
    return formatDateInput(date < minimumDate ? minimumValue : value);
  } catch {
    return value;
  }
}

export function parseAmount(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;

  const compact = String(value ?? "")
    .replace(/\s/g, "")
    .replace(/kr/gi, "")
    .replace("−", "-");

  if (!compact) return 0;

  const commaParts = compact.split(",");
  if (commaParts.length > 2) return 0;

  const wholeKroner = commaParts[0].replace(/\./g, "");
  const normalized =
    commaParts.length === 2
      ? `${wholeKroner}.${commaParts[1]}`
      : wholeKroner;

  if (!/^[+-]?\d+(?:\.\d+)?$/.test(normalized)) return 0;

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function isNegativeAmountInput(value) {
  return /[-−]/.test(String(value ?? ""));
}

export function formatNumbers(value) {
  return new Intl.NumberFormat("nb-NO").format(parseAmount(value));
}

export function formatKr(value) {
  return `${formatNumbers(value)} kr`;
}

export function formatRoundedKr(value) {
  return `${new Intl.NumberFormat("nb-NO").format(Math.round(parseAmount(value)))} kr`;
}

export function roundToWholeKroner(value) {
  return Math.round(parseAmount(value));
}

export function roundDownToNearestThousand(value) {
  return Math.floor(parseAmount(value) / 1000) * 1000;
}

export function dateParts(value) {
  const date = parseNorwegianDate(value);
  return {
    day: date.getDate(),
    month: date.getMonth(),
    year: date.getFullYear(),
  };
}
