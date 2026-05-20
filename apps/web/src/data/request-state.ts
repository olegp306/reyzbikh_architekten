export const leadSearchDebounceMs = 300;
export const loadingLeadRowsLabel = "Updating leads...";

export function createLeadLoadingLabel(isLoading: boolean): string {
  return isLoading ? loadingLeadRowsLabel : "";
}

export function createRequestSequencer() {
  let latest = 0;

  return {
    next() {
      latest += 1;
      return latest;
    },
    isLatest(requestId: number) {
      return requestId === latest;
    }
  };
}
