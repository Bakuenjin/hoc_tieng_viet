/** "25.000", "25 000" and "25000" are the same number, "7:30", "7.30" and "7h30" the same time. */
export const onlyDigits = (s: string) => s.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
export const sameNumber = (a: string, b: string) => !!onlyDigits(a) && onlyDigits(a) === onlyDigits(b)
