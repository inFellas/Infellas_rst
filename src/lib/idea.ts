export const ideaFields = ["name", "tagline", "audience", "problem", "solution"] as const;
export type Idea = Record<typeof ideaFields[number], string>;
export const blankIdea: Idea = { name: "", tagline: "", audience: "", problem: "", solution: "" };
export const draftKey = "infellas.idea.v1";

export function readIdea(): Idea {
  try {
    const saved = JSON.parse(sessionStorage.getItem(draftKey) || "null");
    if (saved && ideaFields.every(key => typeof saved[key] === "string")) {
      const draft = { ...blankIdea };
      for (const key of ideaFields) draft[key] = saved[key].slice(0, key === "name" || key === "tagline" ? 200 : 700);
      return draft;
    }
  } catch { /* A private browser can block storage. */ }
  return blankIdea;
}
