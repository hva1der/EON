// SUPPORT FUNCTIONS

// Normalize input date (remove separators if present)
function normalizeDate(stringDate) {
  const cleaned = stringDate.replace(/[./]/g, "");

  if (!/^\d{6}(\d{2})?$/.test(cleaned)) {
    throw new Error("Invalid format");
  }

  const day = parseInt(cleaned.slice(0, 2), 10);
  const month = parseInt(cleaned.slice(2, 4), 10) - 1;

  let year;

  if (cleaned.length === 6) {
    const yearShort = parseInt(cleaned.slice(4, 6), 10);
    year = yearShort >= 50 ? 1900 + yearShort : 2000 + yearShort;
  } else {
    year = parseInt(cleaned.slice(4, 8), 10);
  }

  const date = new Date(year, month, day);

  // Validate date
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    throw new Error("Invalid date");
  }

  return date;
}

// UTILITIES
// find number of award months
export function findAwardLength(date1, date2) {
  const normalizedEDate = normalizeDate(date1);
  const normalizedEndDate = normalizeDate(date2);
  const awardlength =
    normalizedEndDate.getMonth() - normalizedEDate.getMonth() + 1;

  return awardlength;
}

// determines if benefit is awarded for whole, or part of year (both late start and early end, or both)
export function isAwardFullYear(year, eDate, endDate) {
  const firstOfJanuary = new Date(year, 0, 1);
  const lastOfDecember = new Date(year, 11, 31);
  const normalizedEDate = normalizeDate(eDate);
  const normalizedEndDate = normalizeDate(endDate);

  if (normalizedEDate === firstOfJanuary) {
    if (normalizedEndDate === lastOfDecember) {
      return true;
    }
  } else return false;
}

// format numbers to norwegian format: 123 456,78

export function formatNumbers(num) {
  return new Intl.NumberFormat("nb-NO").format(num);
}

// format dates (returns object with date, date + 1 day, and date -1 day)

export function formatDate(inputDate) {
  const date = normalizeDate(inputDate);

  // Previous day
  const previousDate = new Date(date);
  previousDate.setDate(date.getDate() - 1);

  // Subsequent day
  const subsequentDate = new Date(date);
  subsequentDate.setDate(date.getDate() + 1);

  const formatter = (d) =>
    new Intl.DateTimeFormat("nb-NO", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(d);

  return {
    date: formatter(date),
    dayBefore: formatter(previousDate),
    dayAfter: formatter(subsequentDate),
  };
}
