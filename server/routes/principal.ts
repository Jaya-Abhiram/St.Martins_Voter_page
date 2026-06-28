import { Router } from "express";
import multer from "multer";
import fs from "node:fs";
import path from "node:path";
import { requirePrincipal, PrincipalRequest } from "../middleware/auth";
import { AppError } from "../lib/errors";
import { ensureDraftElection, endElection, getCurrentElection, getDashboardStats, publishResults, startElection } from "../services/electionService";
import { candidateFormSchema, electionFormSchema, gradeFormSchema, positionFormSchema, sectionFormSchema } from "../../shared/contracts";
import { prisma } from "../db/prisma";

export const principalRouter = Router();

const uploadDir = path.join(process.cwd(), "server", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
      const suffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      cb(null, `${suffix}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`);
    }
  }),
  limits: {
    fileSize: 5 * 1024 * 1024
  }
});

principalRouter.use(requirePrincipal);

principalRouter.get("/grades", async (_req, res, next) => {
  try {
    const grades = await prisma.grade.findMany({
      orderBy: { name: "asc" },
      include: {
        sections: {
          orderBy: { name: "asc" }
        }
      }
    });
    return res.json(grades);
  } catch (error) {
    return next(error);
  }
});

principalRouter.post("/grades", async (req, res, next) => {
  try {
    const data = gradeFormSchema.parse(req.body);
    const existing = await prisma.grade.findUnique({ where: { name: data.name } });
    if (existing) {
      throw new AppError(409, `Grade ${data.name} already exists.`);
    }
    const grade = await prisma.grade.create({ data: { name: data.name } });
    return res.status(201).json(grade);
  } catch (error) {
    return next(error);
  }
});

principalRouter.delete("/grades/:id", async (req, res, next) => {
  try {
    const existing = await prisma.grade.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      throw new AppError(404, "Grade not found");
    }
    await prisma.grade.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

principalRouter.post("/grades/:gradeId/sections", async (req, res, next) => {
  try {
    const data = sectionFormSchema.parse(req.body);
    const grade = await prisma.grade.findUnique({ where: { id: req.params.gradeId } });
    if (!grade) {
      throw new AppError(404, "Grade not found");
    }
    const existing = await prisma.gradeSection.findUnique({
      where: { gradeId_name: { gradeId: req.params.gradeId, name: data.name } }
    });
    if (existing) {
      throw new AppError(409, `Section "${data.name}" already exists in this grade.`);
    }

    const section = await prisma.gradeSection.create({
      data: {
        gradeId: req.params.gradeId,
        name: data.name,
        studentCount: data.studentCount
      }
    });

    const students = Array.from({ length: data.studentCount }, (_, i) => ({
      gradeId: req.params.gradeId,
      sectionId: section.id,
      rollNumber: i + 1
    }));

    await prisma.student.createMany({ data: students });

    return res.status(201).json(
      await prisma.gradeSection.findUnique({
        where: { id: section.id },
        include: { grade: true }
      })
    );
  } catch (error) {
    return next(error);
  }
});

principalRouter.put("/sections/:id", async (req, res, next) => {
  try {
    const data = sectionFormSchema.parse(req.body);
    const existing = await prisma.gradeSection.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      throw new AppError(404, "Section not found");
    }

    const oldCount = existing.studentCount;

    const section = await prisma.gradeSection.update({
      where: { id: req.params.id },
      data: { studentCount: data.studentCount }
    });

    if (data.studentCount > oldCount) {
      const newStudents = Array.from({ length: data.studentCount - oldCount }, (_, i) => ({
        gradeId: existing.gradeId,
        sectionId: existing.id,
        rollNumber: oldCount + i + 1
      }));
      await prisma.student.createMany({ data: newStudents });
    } else if (data.studentCount < oldCount) {
      await prisma.student.deleteMany({
        where: {
          sectionId: existing.id,
          rollNumber: { gt: data.studentCount }
        }
      });
    }

    return res.json(section);
  } catch (error) {
    return next(error);
  }
});

principalRouter.delete("/sections/:id", async (req, res, next) => {
  try {
    const existing = await prisma.gradeSection.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      throw new AppError(404, "Section not found");
    }
    await prisma.gradeSection.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

principalRouter.get("/me", (req: PrincipalRequest, res) => {
  return res.json({
    authenticated: true,
    username: req.principal?.username ?? null
  });
});

principalRouter.get("/dashboard", async (_req, res, next) => {
  try {
    const data = await getDashboardStats();
    return res.json(data);
  } catch (error) {
    return next(error);
  }
});

principalRouter.get("/results", async (_req, res, next) => {
  try {
    const election = await prisma.election.findFirst({
      where: { status: { in: ["ENDED", "PUBLISHED"] } },
      orderBy: { createdAt: "desc" }
    });
    if (!election) {
      return res.status(404).json({ error: "Results are not available yet." });
    }

    return res.json({
      election,
      positions: await getResultSummary(election.id)
    });
  } catch (error) {
    return next(error);
  }
});

principalRouter.get("/election", async (_req, res, next) => {
  try {
    return res.json(await getCurrentElection());
  } catch (error) {
    return next(error);
  }
});

principalRouter.post("/election", async (req, res, next) => {
  try {
    const latest = await prisma.election.findFirst({
      orderBy: { createdAt: "desc" }
    });
    if (latest?.status === "DRAFT") {
      return res.json(latest);
    }
    if (latest && latest.status !== "PUBLISHED") {
      throw new AppError(409, "Publish the current election before creating a new draft.");
    }
    const data = electionFormSchema.parse(req.body);
    const election = await prisma.election.create({
      data: {
        title: data.title,
        description: data.description || null,
        status: "DRAFT"
      }
    });
    return res.status(201).json(election);
  } catch (error) {
    return next(error);
  }
});

principalRouter.put("/election/:id", async (req, res, next) => {
  try {
    const existing = await prisma.election.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      throw new AppError(404, "Election not found");
    }
    if (existing.status !== "DRAFT") {
      throw new AppError(409, "Only draft elections can be edited.");
    }
    const data = electionFormSchema.parse(req.body);
    return res.json(
      await prisma.election.update({
        where: { id: req.params.id },
        data: {
          title: data.title,
          description: data.description || null
        }
      })
    );
  } catch (error) {
    return next(error);
  }
});

principalRouter.post("/election/:id/start", async (req, res, next) => {
  try {
    return res.json(await startElection(req.params.id));
  } catch (error) {
    return next(error);
  }
});

principalRouter.post("/election/:id/end", async (req, res, next) => {
  try {
    return res.json(await endElection(req.params.id));
  } catch (error) {
    return next(error);
  }
});

principalRouter.post("/election/:id/publish", async (req, res, next) => {
  try {
    return res.json(await publishResults(req.params.id));
  } catch (error) {
    return next(error);
  }
});

principalRouter.get("/positions", async (_req, res, next) => {
  try {
    const election = await getCurrentElection();
    return res.json(
      await prisma.position.findMany({
        where: { electionId: election.id },
        orderBy: { order: "asc" },
        include: {
          candidates: { orderBy: { order: "asc" } }
        }
      })
    );
  } catch (error) {
    return next(error);
  }
});

principalRouter.post("/positions", async (req, res, next) => {
  try {
    const data = positionFormSchema.parse(req.body);
    const election = await ensureDraftElection();
    return res.status(201).json(
      await prisma.position.create({
        data: {
          electionId: election.id,
          name: data.name,
          description: data.description || null,
          order: data.order
        }
      })
    );
  } catch (error) {
    return next(error);
  }
});

principalRouter.put("/positions/:id", async (req, res, next) => {
  try {
    const existing = await prisma.position.findUnique({
      where: { id: req.params.id },
      include: { election: true }
    });
    if (!existing) {
      throw new AppError(404, "Position not found");
    }
    if (existing.election.status !== "DRAFT") {
      throw new AppError(409, "Positions can only be edited in a draft election.");
    }
    const data = positionFormSchema.parse(req.body);
    return res.json(
      await prisma.position.update({
        where: { id: req.params.id },
        data: {
          name: data.name,
          description: data.description || null,
          order: data.order
        }
      })
    );
  } catch (error) {
    return next(error);
  }
});

principalRouter.delete("/positions/:id", async (req, res, next) => {
  try {
    const existing = await prisma.position.findUnique({
      where: { id: req.params.id },
      include: { election: true }
    });
    if (!existing) {
      throw new AppError(404, "Position not found");
    }
    if (existing.election.status !== "DRAFT") {
      throw new AppError(409, "Positions can only be removed in a draft election.");
    }
    await prisma.position.delete({
      where: { id: req.params.id }
    });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

principalRouter.post("/positions/reorder", async (req, res, next) => {
  try {
    const positionIds = Array.isArray(req.body.positionIds) ? req.body.positionIds : [];
    if (!positionIds.length) {
      throw new AppError(400, "positionIds must be a non-empty array");
    }

    const editableElection = await prisma.election.findFirst({
      where: { status: "DRAFT" },
      orderBy: { createdAt: "desc" }
    });
    if (!editableElection) {
      throw new AppError(409, "Create a draft election before reordering positions.");
    }

    const positions = await prisma.position.findMany({
      where: { id: { in: positionIds } },
      include: { election: true }
    });
    const allEditable = positions.every((position) => position.electionId === editableElection.id && position.election.status === "DRAFT");
    if (!allEditable) {
      throw new AppError(409, "Positions can only be reordered in a draft election.");
    }

    await prisma.$transaction(
      positionIds.map((id: string, index: number) =>
        prisma.position.update({
          where: { id },
          data: { order: index }
        })
      )
    );

    return res.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

principalRouter.post("/candidates", upload.single("photo"), async (req, res, next) => {
  try {
    const data = candidateFormSchema.parse(req.body);
    const position = await prisma.position.findUnique({
      where: { id: data.positionId },
      include: { election: true }
    });
    if (!position) {
      throw new AppError(404, "Position not found");
    }
    if (position.election.status !== "DRAFT") {
      throw new AppError(409, "Candidates can only be added to a draft election.");
    }
    const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;

    return res.status(201).json(
      await prisma.candidate.create({
        data: {
          positionId: data.positionId,
          name: data.name,
          bio: data.bio || null,
          order: data.order,
          photoUrl
        }
      })
    );
  } catch (error) {
    return next(error);
  }
});

principalRouter.put("/candidates/:id", upload.single("photo"), async (req, res, next) => {
  try {
    const data = candidateFormSchema.parse(req.body);
    const existing = await prisma.candidate.findUnique({
      where: { id: req.params.id },
      include: { position: { include: { election: true } } }
    });
    if (!existing) {
      throw new AppError(404, "Candidate not found");
    }
    if (existing.position.election.status !== "DRAFT") {
      throw new AppError(409, "Candidates can only be edited in a draft election.");
    }
    const photoUrl = req.file ? `/uploads/${req.file.filename}` : undefined;

    return res.json(
      await prisma.candidate.update({
        where: { id: req.params.id },
        data: {
          positionId: data.positionId,
          name: data.name,
          bio: data.bio || null,
          order: data.order,
          ...(photoUrl ? { photoUrl } : {})
        }
      })
    );
  } catch (error) {
    return next(error);
  }
});

principalRouter.delete("/candidates/:id", async (req, res, next) => {
  try {
    const existing = await prisma.candidate.findUnique({
      where: { id: req.params.id },
      include: { position: { include: { election: true } } }
    });
    if (!existing) {
      throw new AppError(404, "Candidate not found");
    }
    if (existing.position.election.status !== "DRAFT") {
      throw new AppError(409, "Candidates can only be removed in a draft election.");
    }
    await prisma.candidate.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});
