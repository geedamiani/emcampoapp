/**
 * PERIOD UTILITIES
 *
 * Periods: a 4-digit year string ("2026") or "all" (no filter).
 * URL param: ?semester=2026 or ?semester=all
 * Default: the current year once it has a match, otherwise the latest year that has one.
 */

export type Semester = string // "YYYY" | "all"

/** Check if a date string (YYYY-MM-DD) falls within the period. "all" matches everything. */
export function isDateInSemester(dateStr: string, period: Semester): boolean {
  if (period === 'all') return true
  return dateStr.startsWith(period + '-')
}

/** Get unique years from match dates, sorted most recent first */
export function getSemestersWithMatches(matchDates: string[]): Semester[] {
  const set = new Set<string>()
  for (const d of matchDates) {
    if (d) set.add(d.slice(0, 4))
  }
  return Array.from(set).sort((a, b) => Number(b) - Number(a))
}

/**
 * Default period: the current year once it has a match. Until then, the latest
 * year with matches, so the panel is not empty when the year turns.
 */
export function getDefaultSemester(matchDates: string[], currentYear = String(new Date().getFullYear())): Semester {
  const years = getSemestersWithMatches(matchDates)
  if (years.length === 0 || years.includes(currentYear)) return currentYear
  return years.find(year => year < currentYear) ?? years[0]
}

/** Resolve period from URL param. "all" or a year with matches are valid. */
export function resolveSemester(
  param: string | null,
  matchDates: string[],
  currentYear = String(new Date().getFullYear()),
): Semester {
  if (param === 'all') return 'all'
  if (param && getSemestersWithMatches(matchDates).includes(param)) return param
  return getDefaultSemester(matchDates, currentYear)
}
