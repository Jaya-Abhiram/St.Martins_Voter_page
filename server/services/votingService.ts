import { Prisma } from "@prisma/client";
import { prisma } from "../db/prisma";
import { AppError } from "../lib/errors";
import { signVerificationToken, verifyVerificationToken } from "../lib/jwt";

export async function verifyStudentForVoting(grade: number, section: string, rollNumber: number, isPresent: boolean) {
  const election = await prisma.election.findFirst({
    where: { status: "LIVE" },
    orderBy: { createdAt: "desc" }
  });

  if (!election) {
    throw new AppError(409, "Voting is not currently active.");
  }

  const gradeRecord = await prisma.grade.findUnique({
    where: { name: grade },
    include: {
      sections: {
        where: { name: section }
      }
    }
  });

  if (!gradeRecord || gradeRecord.sections.length === 0) {
    throw new AppError(404, "Class and section combination not found.");
  }

  const sectionRecord = gradeRecord.sections[0];

  if (rollNumber < 1 || rollNumber > sectionRecord.studentCount) {
    throw new AppError(404, `Roll number must be between 1 and ${sectionRecord.studentCount} for this class and section.`);
  }

  let student = await prisma.student.findUnique({
    where: {
      gradeId_sectionId_rollNumber: {
        gradeId: gradeRecord.id,
        sectionId: sectionRecord.id,
        rollNumber
      }
    }
  });

  if (!student) {
    student = await prisma.student.create({
      data: {
        gradeId: gradeRecord.id,
        sectionId: sectionRecord.id,
        rollNumber,
        isPresent,
        hasVoted: false
      }
    });
  } else {
    if (student.hasVoted) {
      throw new AppError(409, "This student has already voted.");
    }

    student = await prisma.student.update({
      where: { id: student.id },
      data: { isPresent }
    });
  }

  if (!isPresent) {
    return {
      token: null,
      student: {
        id: student.id,
        grade: gradeRecord.name,
        section: sectionRecord.name,
        rollNumber: student.rollNumber
      },
      election: null,
      positions: [],
      absent: true
    };
  }

  const positions = await prisma.position.findMany({
    where: {
      electionId: election.id,
      isActive: true
    },
    orderBy: { order: "asc" },
    include: {
      candidates: {
        orderBy: { order: "asc" }
      }
    }
  });

  const token = signVerificationToken({
    role: "voter",
    studentId: student.id,
    electionId: election.id
  });

  return {
    token,
    student: {
      id: student.id,
      grade: gradeRecord.name,
      section: sectionRecord.name,
      rollNumber: student.rollNumber
    },
    election: {
      id: election.id,
      title: election.title,
      status: election.status
    },
    positions,
    absent: false
  };
}

export async function submitVote(token: string, selections: { positionId: string; candidateId: string }[]) {
  const payload = verifyVerificationToken(token);

  if (payload.role !== "voter") {
    throw new AppError(401, "Invalid voting token");
  }

  const election = await prisma.election.findUnique({
    where: { id: payload.electionId },
    include: {
      positions: {
        include: {
          candidates: true
        }
      }
    }
  });

  if (!election || election.status !== "LIVE") {
    throw new AppError(409, "Voting is no longer active.");
  }

  const student = await prisma.student.findUnique({
    where: { id: payload.studentId }
  });

  if (!student) {
    throw new AppError(404, "Student not found.");
  }

  if (student.hasVoted) {
    throw new AppError(409, "This student has already voted.");
  }

  const positionIds = new Set(election.positions.map((position) => position.id));
  const candidateMap = new Map(
    election.positions.flatMap((position) =>
      position.candidates.map((candidate) => [candidate.id, { positionId: position.id, candidateId: candidate.id }])
    )
  );

  if (selections.length !== election.positions.length) {
    throw new AppError(400, "All positions must have exactly one selection.");
  }

  for (const selection of selections) {
    if (!positionIds.has(selection.positionId)) {
      throw new AppError(400, "Invalid position selected.");
    }

    const candidate = candidateMap.get(selection.candidateId);
    if (!candidate || candidate.positionId !== selection.positionId) {
      throw new AppError(400, "Invalid candidate selected for the chosen position.");
    }
  }

  await prisma.$transaction(async (tx) => {
    const reservation = await tx.student.updateMany({
      where: {
        id: payload.studentId,
        hasVoted: false
      },
      data: {
        hasVoted: true,
        votedAt: new Date()
      }
    });

    if (reservation.count === 0) {
      throw new AppError(409, "This student has already voted.");
    }

    await tx.vote.createMany({
      data: selections.map((selection) => ({
        electionId: payload.electionId,
        studentId: payload.studentId,
        positionId: selection.positionId,
        candidateId: selection.candidateId
      }))
    });
  });

  return {
    success: true
  };
}

export async function getVotingBallot(token: string) {
  const payload = verifyVerificationToken(token);

  if (payload.role !== "voter") {
    throw new AppError(401, "Invalid voting token");
  }

  const [student, election] = await Promise.all([
    prisma.student.findUnique({
      where: { id: payload.studentId },
      include: {
        grade: true,
        section: true
      }
    }),
    prisma.election.findUnique({
      where: { id: payload.electionId },
      include: {
        positions: {
          where: { isActive: true },
          orderBy: { order: "asc" },
          include: {
            candidates: {
              orderBy: { order: "asc" }
            }
          }
        }
      }
    })
  ]);

  if (!student || !election) {
    throw new AppError(404, "Voting session not found.");
  }

  return {
    student: {
      id: student.id,
      grade: student.grade.name,
      section: student.section.name,
      rollNumber: student.rollNumber
    },
    election,
    positions: election.positions
  };
}