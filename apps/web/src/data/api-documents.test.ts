import { afterEach, describe, expect, it, vi } from "vitest";
import { createDocumentExportPath, createDocumentListViewModelFromApi, loadDocumentListViewModel } from "./api-documents";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("API document list view model", () => {
  it("maps API documents into table rows and totals", () => {
    const viewModel = createDocumentListViewModelFromApi({
      items: [
        {
          id: "DOC-2026-018",
          documentDate: "2026-05-13",
          documentType: "honorarangebot",
          documentStatus: "sent",
          title: "Angebot LP1-4 Fam. Mueller",
          leadId: "L-2026-014",
          owner: "Katya",
          amountNetEur: 8380
        },
        {
          id: "DOC-2026-019",
          documentDate: "2026-05-14",
          documentType: "vertrag",
          documentStatus: "draft",
          title: "Draft contract",
          owner: "Katya"
        }
      ],
      meta: { total: 2, limit: 25, offset: 0 }
    });

    expect(viewModel.rows).toEqual([
      {
        id: "DOC-2026-018",
        title: "Angebot LP1-4 Fam. Mueller",
        detail: "honorarangebot - L-2026-014",
        documentDate: "13.05",
        status: "sent",
        owner: "Katya",
        amount: "8380 EUR"
      },
      {
        id: "DOC-2026-019",
        title: "Draft contract",
        detail: "vertrag - unlinked",
        documentDate: "14.05",
        status: "draft",
        owner: "Katya",
        amount: "-"
      }
    ]);
    expect(viewModel.total).toBe(2);
    expect(viewModel.sentTotal).toBe(1);
    expect(viewModel.draftTotal).toBe(1);
  });

  it("loads documents from the CRM API with filters", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ items: [], meta: { total: 0, limit: 25, offset: 0 } })
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await loadDocumentListViewModel({ documentStatus: "sent", documentType: "honorarangebot", leadId: "L-2026-014" });

    expect(fetchMock).toHaveBeenCalledWith("/api/documents?documentStatus=sent&documentType=honorarangebot&leadId=L-2026-014");
  });

  it("builds document export URLs from active filters", () => {
    expect(
      createDocumentExportPath({
        documentStatus: "sent",
        documentType: "honorarangebot",
        leadId: "L-2026-014"
      })
    ).toBe("/api/documents/export.csv?documentStatus=sent&documentType=honorarangebot&leadId=L-2026-014");
  });

  it("builds a base document export URL without filters", () => {
    expect(createDocumentExportPath()).toBe("/api/documents/export.csv");
  });
});
