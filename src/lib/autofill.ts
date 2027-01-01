/**
 * For every field that is written in. An iPhone guesses from the words around a field what belongs in it,
 * so next to "phone number" it offers the learner's own one. It ignores autocomplete="off" by itself,
 * but leaves a search alone. That only works with both together.
 */
export const NO_AUTOFILL = { name: 'search', autoComplete: 'off', writingsuggestions: 'false' } as const
