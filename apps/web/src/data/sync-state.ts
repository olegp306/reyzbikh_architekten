export type SyncState = "loading" | "loaded" | "error";

const labels: Record<SyncState, string> = {
  loading: "Loading API",
  loaded: "API synced",
  error: "Fallback data"
};

export function syncStateLabel(state: SyncState): string {
  return labels[state];
}
