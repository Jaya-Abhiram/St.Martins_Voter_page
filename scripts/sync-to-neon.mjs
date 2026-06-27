import "dotenv/config";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const localUrl = "postgresql://postgres:postgres@localhost:5432/st_martins_voter_counter";

if (!process.env.DATABASE_URL) {
  throw new Error("Missing DATABASE_URL in .env");
}

const source = new PrismaClient({
  datasources: {
    db: {
      url: localUrl
    }
  }
});

function sqlValue(value) {
  if (value === null || value === undefined) return "NULL";
  if (value instanceof Date) return `'${value.toISOString()}'`;
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  if (typeof value === "number") return String(value);
  return `'${String(value).replace(/'/g, "''")}'`;
}

function buildInsert(table, columns, rows) {
  if (!rows.length) return "";
  const values = rows
    .map((row) => `(${columns.map((column) => sqlValue(row[column])).join(", ")})`)
    .join(",\n");
  return `INSERT INTO "${table}" (${columns.map((column) => `"${column}"`).join(", ")}) VALUES\n${values};\n`;
}

async function main() {
  const [elections, positions, candidates, grades, sections, students, votes] = await Promise.all([
    source.election.findMany(),
    source.position.findMany(),
    source.candidate.findMany(),
    source.grade.findMany(),
    source.gradeSection.findMany(),
    source.student.findMany(),
    source.vote.findMany()
  ]);

  console.log(
    JSON.stringify({
      elections: elections.length,
      positions: positions.length,
      candidates: candidates.length,
      grades: grades.length,
      sections: sections.length,
      students: students.length,
      votes: votes.length
    })
  );

  const statements = [
    'TRUNCATE TABLE "Vote", "Candidate", "Position", "Student", "GradeSection", "Grade", "Election" RESTART IDENTITY CASCADE;',
    buildInsert("Election", ["id", "title", "description", "status", "resultsPublished", "startedAt", "endedAt", "publishedAt", "createdAt", "updatedAt"], elections),
    buildInsert("Position", ["id", "electionId", "name", "description", "order", "isActive", "createdAt", "updatedAt"], positions),
    buildInsert("Candidate", ["id", "positionId", "name", "bio", "photoUrl", "order", "createdAt", "updatedAt"], candidates),
    buildInsert("Grade", ["id", "name", "createdAt", "updatedAt"], grades),
    buildInsert("GradeSection", ["id", "gradeId", "name", "studentCount", "createdAt", "updatedAt"], sections),
    buildInsert("Student", ["id", "gradeId", "sectionId", "rollNumber", "isPresent", "hasVoted", "votedAt", "createdAt", "updatedAt"], students),
    buildInsert("Vote", ["id", "electionId", "studentId", "positionId", "candidateId", "createdAt"], votes)
  ].filter(Boolean);

  const sql = `${statements.join("\n")}\n`;
  const filePath = path.join(os.tmpdir(), `neon-seed-${Date.now()}.sql`);
  await fs.writeFile(filePath, sql, "utf8");

  try {
    const prismaCmd = process.platform === "win32" ? "node_modules\\.bin\\prisma.cmd" : "./node_modules/.bin/prisma";
    const result = spawnSync(
      process.platform === "win32" ? "cmd" : prismaCmd,
      process.platform === "win32"
        ? ["/c", prismaCmd, "db", "execute", "--schema", "prisma/schema.prisma", "--file", filePath]
        : ["db", "execute", "--schema", "prisma/schema.prisma", "--file", filePath],
      {
        stdio: "inherit",
        env: process.env
      }
    );

    if (result.status !== 0) {
      throw new Error(`Prisma db execute failed with exit code ${result.status ?? "unknown"}`);
    }

    console.log("Copy complete");
  } finally {
    await fs.unlink(filePath).catch(() => undefined);
    await source.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
