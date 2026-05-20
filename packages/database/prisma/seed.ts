import { PrismaClient } from "@prisma/client";
import {
  sampleActivities,
  sampleClients,
  sampleColdTargets,
  sampleContentCases,
  sampleDocuments,
  sampleLeads,
  samplePriceRows,
  sampleProjects,
  sampleProjectTeamMembers,
  sampleTasks
} from "../src/seed-data";

const prisma = new PrismaClient();

const asDate = (value: string) => new Date(value);
const optionalDate = (value?: string) => (value ? new Date(value) : undefined);

async function main() {
  for (const client of sampleClients) {
    await prisma.client.upsert({
      where: { id: client.id },
      update: {},
      create: {
        id: client.id,
        createdDate: asDate(client.createdDate),
        name: client.name,
        clientType: client.clientType,
        language: client.language,
        whatsapp: client.whatsapp,
        email: client.email,
        phone: client.phone,
        address: client.address,
        source: client.source,
        referredBy: client.referredBy,
        notes: client.notes
      }
    });
  }

  for (const lead of sampleLeads) {
    await prisma.lead.upsert({
      where: { id: lead.id },
      update: {},
      create: {
        ...lead,
        createdDate: asDate(lead.createdDate),
        kpSentDate: optionalDate(lead.kpSentDate),
        followupDate: optionalDate(lead.followupDate)
      }
    });
  }

  for (const priceRow of samplePriceRows) {
    await prisma.priceRow.upsert({ where: { id: priceRow.id }, update: {}, create: priceRow });
  }

  for (const project of sampleProjects) {
    await prisma.project.upsert({
      where: { id: project.id },
      update: {},
      create: {
        ...project,
        contractDate: asDate(project.contractDate)
      }
    });
  }

  for (const target of sampleColdTargets) {
    await prisma.coldTarget.upsert({ where: { id: target.id }, update: {}, create: target });
  }

  for (const document of sampleDocuments) {
    await prisma.document.upsert({
      where: { id: document.id },
      update: {},
      create: {
        ...document,
        createdAt: asDate(document.createdAt),
        documentDate: asDate(document.documentDate)
      }
    });
  }

  for (const task of sampleTasks) {
    await prisma.task.upsert({
      where: { id: task.id },
      update: {},
      create: {
        ...task,
        createdAt: asDate(task.createdAt),
        dueDate: asDate(task.dueDate)
      }
    });
  }

  for (const activity of sampleActivities) {
    await prisma.activity.upsert({
      where: { id: activity.id },
      update: {},
      create: {
        ...activity,
        createdAt: asDate(activity.createdAt),
        activityDate: asDate(activity.activityDate)
      }
    });
  }

  for (const member of sampleProjectTeamMembers) {
    await prisma.projectTeamMember.upsert({
      where: { id: member.id },
      update: {},
      create: {
        ...member,
        createdAt: asDate(member.createdAt),
        activeFrom: asDate(member.activeFrom)
      }
    });
  }

  for (const contentCase of sampleContentCases) {
    await prisma.contentCase.upsert({
      where: { id: contentCase.id },
      update: {},
      create: {
        ...contentCase,
        createdAt: asDate(contentCase.createdAt),
        caseDate: asDate(contentCase.caseDate)
      }
    });
  }
}

await main();
await prisma.$disconnect();
