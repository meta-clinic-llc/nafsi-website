// Human-readable diagnostics are truncated; equality must use complete tokens.
export const equalDomTokens = (left, right) => JSON.stringify(left) === JSON.stringify(right);
