/** True once the first page of this visit is running. Pages reached by a link after that do not play the opening. */
export const visit = { started: false };

/** Remembers that the opening has been seen, so that the next visit starts with the page itself. */
export const OPENING_COOKIE = "acilis";
