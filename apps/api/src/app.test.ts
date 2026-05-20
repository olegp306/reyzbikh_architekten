import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";

describe("CRM API", () => {
  const app = createApp();

  it("returns health status", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok", service: "reyzbikh-crm-api" });
  });

  it("lists sample leads with related client names", async () => {
    const response = await request(app).get("/api/leads");

    expect(response.status).toBe(200);
    expect(response.body.items[0]).toMatchObject({
      id: "L-2026-014",
      clientName: "Fam. Mueller"
    });
  });
});
