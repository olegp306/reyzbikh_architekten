export const supportPlaceholders = [
  "Tell us what is not working, and what you expected to happen.",
  "Describe a new feature or workflow that would make this screen easier.",
  "What feels confusing, slow, repetitive, or annoying here?",
  "Paste a support question, bug report, or improvement idea. We will classify it with AI later."
] as const;

export type SupportContextInput = {
  activeNavigation: string;
  selectedEntityId?: string;
  searchText?: string;
  filter?: string;
  sort?: string;
};

export function createSupportContext(input: SupportContextInput): string {
  return [
    `Section: ${input.activeNavigation}`,
    input.selectedEntityId ? `Selected: ${input.selectedEntityId}` : "",
    input.searchText ? `Search: ${input.searchText}` : "",
    input.filter ? `Filter: ${input.filter}` : "",
    input.sort ? `Sort: ${input.sort}` : ""
  ]
    .filter(Boolean)
    .join("; ");
}

export function pickSupportPlaceholder(section: string): string {
  const index = Math.abs(
    section.split("").reduce((total, char) => total + char.charCodeAt(0), 0)
  ) % supportPlaceholders.length;

  return supportPlaceholders[index] ?? supportPlaceholders[0];
}
