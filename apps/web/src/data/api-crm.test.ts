import { describe, expect, it } from "vitest";
import { createCrmViewModelFromApi } from "./api-crm";

describe("API CRM view model", () => {
  it("converts dashboard metric values to display strings", () => {
    const viewModel = createCrmViewModelFromApi({
      dashboard: {
        metrics: [{ label: "Hot leads", value: 1, hint: "Need attention" }]
      },
      leads: { items: [] }
    });

    expect(viewModel.dashboardMetrics).toEqual([{ label: "Hot leads", value: "1", hint: "Need attention" }]);
  });

  it("maps API leads to table rows with readable labels", () => {
    const viewModel = createCrmViewModelFromApi({
      dashboard: { metrics: [] },
      leads: {
        items: [
          {
            id: "L-2026-014",
            clientName: "Fam. Mueller",
            createdDate: "2026-05-10",
            temperature: "hot",
            requestType: "efh_standard",
            urgency: "high",
            bgfM2: 145,
            isStandard: true,
            status: "kp_sent",
            outcome: "thinking",
            followupDate: "2026-05-20"
          }
        ]
      }
    });

    expect(viewModel.leadRows[0]).toMatchObject({
      id: "L-2026-014",
      client: "Fam. Mueller",
      request: "EFH standard",
      bgf: "145 m2",
      status: "KP sent",
      statusTone: "sent",
      nextTask: "Follow-up",
      nextTaskDate: "20.05",
      selected: true
    });
  });

  it("builds the selected lead detail model from API data", () => {
    const viewModel = createCrmViewModelFromApi({
      dashboard: { metrics: [] },
      leads: {
        items: [
          {
            id: "L-2026-099",
            clientName: "Other",
            createdDate: "2026-05-20",
            temperature: "warm",
            requestType: "consultation",
            urgency: "medium",
            isStandard: false,
            status: "new",
            outcome: "unknown"
          },
          {
            id: "L-2026-014",
            clientName: "Fam. Mueller",
            createdDate: "2026-05-10",
            temperature: "hot",
            requestType: "efh_standard",
            urgency: "high",
            bgfM2: 145,
            wohnflaecheM2: 110,
            projectAddress: "Chiemgau",
            isStandard: true,
            status: "kp_sent",
            outcome: "thinking",
            missingData: "Cadastral number"
          }
        ]
      }
    });

    expect(viewModel.selectedLead.title).toBe("L-2026-014 · Fam. Mueller");
    expect(viewModel.selectedLead.fields.find((field) => field.label === "Missing data")?.value).toBe("Cadastral number");
  });
});
