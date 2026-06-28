import { ElectionStatus, Prisma } from "@prisma/client";
import { prisma } from "../db/prisma";
import { AppError } from "../lib/errors";

export async function getCurrentElection() {
  const election =
    (await prisma.election.findFirst({
      orderBy: [{ createdAt: "desc" }],
      include: {
        positions: {
          orderBy: { order: "asc" },
          include: {
            candidates: { orderBy: { order: "asc" } }
          }
        }
      }
    })) ??
    (await prisma.election.create({
      data: {
        title: "School Election"
      },
      include: {
        positions: {
          orderBy: { order: "asc" },
          include: {
            candidates: { orderBy: { order: "asc" } }
          }
        }
      }
    }));

  return election;
}

export async function getActiveElectionOrThrow() {
  const election = await prisma.election.findFirst({
    where: {
      status: {
        in: [ElectionStatus.LIVE, ElectionStatus.ENDED, ElectionStatus.PUBLISHED, ElectionStatus.DRAFT]
      }
    },
    orderBy: { createdAt: "desc" },
    include: {
      positions: {
        orderBy: { order: "asc" },
        include: {
          candidates: { orderBy: { order: "asc" } }
        }
      }
    }
  });

  if (!election) {
    throw new AppError(404, "No election found");
  }

  return election;
}

export async function getPublicElectionState() {
  const election = await prisma.election.findFirst({
    orderBy: { createdAt: "desc" }
  });

  const [totalStudents, votedStudents] = await Promise.all([
    prisma.student.count(),
    prisma.student.count({ where: { hasVoted: true } })
  ]);

  const participationPercentage =
    totalStudents === 0 ? 0 : Number(((votedStudents / totalStudents) * 100).toFixed(1));

  if (!election) {
    return {
      status: "DRAFT" as const,
      resultsPublished: false,
      title: null,
      message: "No election has been configured yet.",
      totalStudents,
      votedStudents,
      participationPercentage
    };
  }

  if (election.status === "LIVE") {
    return {
      status: election.status,
      resultsPublished: false,
      title: election.title,
      message: "Voting is currently in progress.",
      totalStudents,
      votedStudents,
      participationPercentage
    };
  }

  if (election.status === "PUBLISHED") {
    return {
      status: election.status,
      resultsPublished: true,
      title: election.title,
      message: "Results have been published.",
      totalStudents,
      votedStudents,
      participationPercentage
    };
  }

  return {
    status: election.status,
    resultsPublished: false,
    title: election.title,
    message: "Election is not currently active.",
    totalStudents,
    votedStudents,
    participationPercentage
  };
}

export async function ensureDraftElection() {
  const draft = await prisma.election.findFirst({
    where: { status: "DRAFT" },
    orderBy: { createdAt: "desc" }
  });

  if (draft) return draft;

  const latest = await prisma.election.findFirst({
    orderBy: { createdAt: "desc" }
  });

  if (latest && latest.status !== "PUBLISHED") {
    throw new AppError(409, "Create a draft only after the current election has been published.");
  }

  return prisma.election.create({
    data: {
      title: "School Election",
      status: "DRAFT"
    }
  });
}

export async function startElection(electionId: string) {
  await prisma.student.updateMany({
    where: { hasVoted: true },
    data: {
      hasVoted: false,
      votedAt: null
    }
  });

  return prisma.election.update({
    where: { id: electionId },
    data: {
      status: "LIVE",
      startedAt: new Date(),
      endedAt: null,
      publishedAt: null,
      resultsPublished: false
    }
  });
}

export async function endElection(electionId: string) {
  return prisma.election.update({
    where: { id: electionId },
    data: {
      status: "ENDED",
      endedAt: new Date()
    }
  });
}

export async function publishResults(electionId: string) {
  return prisma.election.update({
    where: { id: electionId },
    data: {
      status: "PUBLISHED",
      resultsPublished: true,
      publishedAt: new Date()
    }
  });
}

export async function getDashboardStats() {
  const election = await getCurrentElection();
  const [totalStudents, votedStudents, totalPositions, totalCandidates] = await Promise.all([
    prisma.student.count(),
    prisma.student.count({ where: { hasVoted: true } }),
    prisma.position.count({ where: { electionId: election.id } }),
    prisma.candidate.count({
      where: {
        position: { electionId: election.id }
      }
    })
  ]);

  return {
    election,
    totals: {
      totalStudents,
      votedStudents,
      totalPositions,
      totalCandidates,
      participationPercentage:
        totalStudents === 0 ? 0 : Number(((votedStudents / totalStudents) * 100).toFixed(1))
    }
  };
}

export async function getResultSummary(electionId: string) {
  const election = await prisma.election.findUnique({
    where: { id: electionId },
    include: {
      positions: {
        orderBy: { order: "asc" },
        include: {
          candidates: {
            orderBy: { order: "asc" }
          }
        }
      }
    }
  });

  if (!election) {
    throw new AppError(404, "Election not found");
  }

  const voteCounts = await prisma.vote.groupBy({
    by: ["candidateId", "positionId"],
    where: { electionId },
    _count: { candidateId: true }
  });

  const votesByCandidate = new Map(voteCounts.map((entry) => [entry.candidateId, entry._count.candidateId]));

  return election.positions.map((position) => {
    const candidates = position.candidates.map((candidate) => ({
      id: candidate.id,
      name: candidate.name,
      bio: candidate.bio,
      photoUrl: candidate.photoUrl,
      order: candidate.order,
      votes: votesByCandidate.get(candidate.id) ?? 0
    }));

    const totalVotes = candidates.reduce((sum, candidate) => sum + candidate.votes, 0);
    const highestVotes = Math.max(...candidates.map((candidate) => candidate.votes), 0);

    const resultCandidates = candidates.map((candidate) => ({
      ...candidate,
      percentage: totalVotes === 0 ? 0 : Number(((candidate.votes / totalVotes) * 100).toFixed(1)),
      isWinner: candidate.votes === highestVotes && highestVotes > 0
    }));

    return {
      id: position.id,
      name: position.name,
      description: position.description,
      totalVotes,
      winners: resultCandidates.filter((candidate) => candidate.isWinner),
      candidates: resultCandidates
    };
  });
}

export async function getLatestPublishedElection() {
  return prisma.election.findFirst({
    where: { status: "PUBLISHED" },
    orderBy: { publishedAt: "desc" }
  });
}
