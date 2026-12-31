// Minimal rule tables per format. Upstream commitlint rules condensed.
export const COMMITLINT_TABLES: Record<string, string[]> = {
  conventional: [
    "type-enum",
    "subject-case",
    "subject-empty",
    "subject-full-stop",
  ],
  angular: ["type-enum", "subject-case"],
  emoji: [],
  karma: ["type-enum"],
  semantic: ["type-enum"],
  google: [],
  atom: [],
  detailed: [],
  freeform: [],
  emojiKarma: [],
};
export default COMMITLINT_TABLES;
