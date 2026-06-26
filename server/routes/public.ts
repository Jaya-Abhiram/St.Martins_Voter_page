import { Router } from "express";
import { verifyStudentSchema, voteSubmissionSchema } from "../../shared/contracts";
import { getLatestPublishedElection, getPublicElectionState, getResultSummary } from "../services/electionService";
import { getVotingBallot, submitVote, verifyStudentForVoting } from "../services/votingService";

export const publicRouter = Router();

publicRouter.get("/status", async (_req, res, next) => {
  try {
    return res.json(await getPublicElectionState());
  } catch (error) {
    return next(error);
  }
});

publicRouter.post("/verify-student", async (req, res, next) => {
  try {
    const data = verifyStudentSchema.parse(req.body);
    return res.json(await verifyStudentForVoting(data.grade, data.section, data.rollNumber, data.isPresent));
  } catch (error) {
    return next(error);
  }
});

publicRouter.get("/ballot", async (req, res, next) => {
  try {
    const token = String(req.query.token ?? "");
    return res.json(await getVotingBallot(token));
  } catch (error) {
    return next(error);
  }
});

publicRouter.post("/submit", async (req, res, next) => {
  try {
    const data = voteSubmissionSchema.parse(req.body);
    return res.json(await submitVote(data.token, data.selections));
  } catch (error) {
    return next(error);
  }
});

publicRouter.get("/results", async (_req, res, next) => {
  try {
    const election = await getLatestPublishedElection();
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