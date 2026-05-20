import cors from "cors";
import express from "express";
import {
  sampleClients,
  sampleColdTargets,
  sampleContentCases,
  sampleDocuments,
  sampleLeads,
  sampleProjects,
  sampleTasks
} from "@reyzbikh/database";

function withClientNames() {
  const clientsById = new Map(sampleClients.map((client) => [client.id, client]));

  return sampleLeads.map((lead) => ({
    ...lead,
    clientName: clientsById.get(lead.clientId)?.name ?? "Unknown client"
  }));
}

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_request, response) => {
    response.json({ status: "ok", service: "reyzbikh-crm-api" });
  });

  app.get("/api/dashboard", (_request, response) => {
    response.json({
      metrics: [
        { label: "Hot leads", value: sampleLeads.filter((lead) => lead.temperature === "hot").length, hint: "Need attention" },
        { label: "Follow-up today", value: sampleTasks.filter((task) => task.taskType === "follow_up").length, hint: "Open reminders" },
        { label: "Projects active", value: sampleProjects.filter((project) => project.status === "active").length, hint: "Operational projects" },
        { label: "Cold cadence", value: sampleColdTargets.length, hint: "Bautraeger targets" },
        { label: "Open tasks", value: sampleTasks.filter((task) => task.status !== "done").length, hint: "Across workflows" }
      ]
    });
  });

  app.get("/api/clients", (_request, response) => response.json({ items: sampleClients }));
  app.get("/api/leads", (_request, response) => response.json({ items: withClientNames() }));
  app.get("/api/projects", (_request, response) => response.json({ items: sampleProjects }));
  app.get("/api/cold-targets", (_request, response) => response.json({ items: sampleColdTargets }));
  app.get("/api/tasks", (_request, response) => response.json({ items: sampleTasks }));
  app.get("/api/documents", (_request, response) => response.json({ items: sampleDocuments }));
  app.get("/api/content", (_request, response) => response.json({ items: sampleContentCases }));

  return app;
}
