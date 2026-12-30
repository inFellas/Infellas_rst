/** True once the first page of this visit is running. Pages reached by a link after that do not play the opening. */
export const visit = { started: false };

/** Set while the start page is scrolled down, so that a reload from there leaves the opening out. */
export const SKIP_COOKIE = "acilis-atla";
