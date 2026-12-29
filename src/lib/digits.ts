/** "25.000", "25 000" and "25000" are the same number. */
export const onlyDigits = (s: string) => s.replace(/\D/g, '').replace(/^0+(?=\d)/, '')

/** The parts of a time or a date: "7:30", "7h30" and "07.30", or "2/9", "02.09." and "2-9". */
const parts = (s: string) => (s.match(/\d+/g) ?? []).map(Number).join(' ')

export const sameNumber = (typed: string, right: string) => !!onlyDigits(typed) && (onlyDigits(typed) === onlyDigits(right) || (/[:/]/.test(right) && parts(typed) === parts(right)))
