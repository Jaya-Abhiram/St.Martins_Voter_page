import { z } from "zod";

export const loginSchema = z.object({
  username: z.string().min(2),
  password: z.string().min(6)
});

export const verifyStudentSchema = z.object({
  grade: z.coerce.number().int().min(6).max(10),
  section: z.string().min(1).max(20),
  rollNumber: z.coerce.number().int().min(1),
  isPresent: z.boolean()
});

export const voteSubmissionSchema = z.object({
  token: z.string().min(10),
  selections: z.array(
    z.object({
      positionId: z.string().min(1),
      candidateId: z.string().min(1)
    })
  )
});

export const positionFormSchema = z.object({
  name: z.string().min(2).max(120),
  description: z.string().max(280).optional().or(z.literal("")),
  order: z.coerce.number().int().min(0).default(0)
});

export const candidateFormSchema = z.object({
  positionId: z.string().min(1),
  name: z.string().min(2).max(120),
  bio: z.string().max(500).optional().or(z.literal("")),
  order: z.coerce.number().int().min(0).default(0)
});

export const electionFormSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().max(500).optional().or(z.literal(""))
});

export const gradeFormSchema = z.object({
  name: z.coerce.number().int().min(6).max(10)
});

export const sectionFormSchema = z.object({
  name: z.string().min(1).max(20),
  studentCount: z.coerce.number().int().min(1).max(100)
});

export type LoginInput = z.infer<typeof loginSchema>;
export type VerifyStudentInput = z.infer<typeof verifyStudentSchema>;
export type VoteSubmissionInput = z.infer<typeof voteSubmissionSchema>;
export type PositionFormInput = z.infer<typeof positionFormSchema>;
export type CandidateFormInput = z.infer<typeof candidateFormSchema>;
export type ElectionFormInput = z.infer<typeof electionFormSchema>;
export type GradeFormInput = z.infer<typeof gradeFormSchema>;
export type SectionFormInput = z.infer<typeof sectionFormSchema>;

export type ElectionStatus = "DRAFT" | "LIVE" | "ENDED" | "PUBLISHED";

export type CandidateSummary = {
  id: string;
  name: string;
  bio: string | null;
  photoUrl: string | null;
  order: number;
};

export type PositionSummary = {
  id: string;
  name: string;
  description: string | null;
  order: number;
  candidates: CandidateSummary[];
};

export type StudentSummary = {
  id: string;
  grade: number;
  section: string;
  rollNumber: number;
};

export type VotingSession = {
  token: string;
  student: StudentSummary;
  election: {
    id: string;
    title: string;
    status: ElectionStatus;
  };
  positions: PositionSummary[];
};

export type ElectionStatusResponse = {
  status: ElectionStatus;
  resultsPublished: boolean;
  title: string | null;
  message: string;
};

export type ResultCandidate = CandidateSummary & {
  votes: number;
  percentage: number;
  isWinner: boolean;
};

export type ResultPosition = {
  id: string;
  name: string;
  description: string | null;
  totalVotes: number;
  winners: ResultCandidate[];
  candidates: ResultCandidate[];
};