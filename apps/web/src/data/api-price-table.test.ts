import { afterEach, describe, expect, it, vi } from "vitest";
import { createPriceTableViewModelFromApi, loadPriceTableViewModel } from "./api-price-table";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("API price table view model", () => {
  it("maps API price rows into table rows and totals", () => {
    const viewModel = createPriceTableViewModelFromApi({
      items: [
        {
          id: "PRICE-2026-010",
          year: 2026,
          bgfFrom: 145,
          bgfTo: 149,
          wohnflaecheApprox: "~109-112",
          lp13NetEur: 5865,
          lp4NetEur: 2515,
          totalNetEur: 8380,
          vat19Eur: 1590,
          totalGrossEur: 9970
        }
      ],
      meta: { total: 1, limit: 1, offset: 0 }
    });

    expect(viewModel.rows).toEqual([
      {
        id: "PRICE-2026-010",
        bgfRange: "145-149 m2",
        wohnflaecheApprox: "~109-112 m2",
        lp13Net: "5.865 EUR",
        lp4Net: "2.515 EUR",
        totalNet: "8.380 EUR",
        totalGross: "9.970 EUR"
      }
    ]);
    expect(viewModel.total).toBe(1);
    expect(viewModel.minNet).toBe("8.380 EUR");
    expect(viewModel.maxGross).toBe("9.970 EUR");
  });

  it("loads price rows from the CRM API with filters", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ items: [], meta: { total: 0, limit: 0, offset: 0 } })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await loadPriceTableViewModel({ year: 2026, bgfM2: 146 });

    expect(fetchMock).toHaveBeenCalledWith("/api/price-table?year=2026&bgfM2=146");
  });
});
