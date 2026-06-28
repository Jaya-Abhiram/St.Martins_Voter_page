import { useEffect, useMemo, useState, type FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { apiFetch } from "../lib/api";
import { Button, Card } from "../components/ui";
import { Layout } from "../components/Layout";
import { EmptyState } from "../components/EmptyState";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { UserCheck, AlertCircle, CheckCircle2, ArrowRight, ArrowLeft, RefreshCw, Vote as VoteIcon, User, GraduationCap, Edit } from "lucide-react";

type VerifyResponse = {
  token: string | null;
  student: {
    id: string;
    grade: number;
    section: string;
    rollNumber: number;
  };
  election: {
    id: string;
    title: string;
    status: string;
  } | null;
  positions: Array<{
    id: string;
    name: string;
    description: string | null;
    candidates: Array<{
      id: string;
      name: string;
      bio: string | null;
      photoUrl: string | null;
    }>;
  }>;
  absent: boolean;
};

type StatusResponse = {
  status: string;
  resultsPublished: boolean;
  title: string | null;
  message: string;
};

type BallotResponse = {
  student: {
    id: string;
    grade: number;
    section: string;
    rollNumber: number;
  };
  election: {
    id: string;
    title: string;
  };
  positions: Array<{
    id: string;
    name: string;
    description: string | null;
    candidates: Array<{
      id: string;
      name: string;
      bio: string | null;
      photoUrl: string | null;
    }>;
  }>;
};

const emptyVerify = { grade: 6, section: "", rollNumber: 1, isPresent: true };

function getNextVerifyForm(lastVoter: { grade: number; section: string; rollNumber: number } | null) {
  if (!lastVoter) return emptyVerify;
  return {
    grade: lastVoter.grade,
    section: lastVoter.section,
    rollNumber: lastVoter.rollNumber + 1,
    isPresent: true
  };
}

const pageVariants = {
  enter: { x: 60, opacity: 0 },
  center: { x: 0, opacity: 1 },
  exit: { x: -60, opacity: 0 }
};

export function VotingPage() {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [step, setStep] = useState<"verify" | "absent" | "voting" | "review" | "success">("verify");
  const [verifyForm, setVerifyForm] = useState(emptyVerify);
  const [session, setSession] = useState<VerifyResponse | null>(null);
  const [ballot, setBallot] = useState<BallotResponse | null>(null);
  const [token, setToken] = useState("");
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [positionIndex, setPositionIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [successTick, setSuccessTick] = useState(0);
  const [studentLookupEmpty, setStudentLookupEmpty] = useState(false);
  const [lastVoter, setLastVoter] = useState<{ grade: number; section: string; rollNumber: number } | null>(null);
  const [direction, setDirection] = useState(1);

  useEffect(() => {
    apiFetch<StatusResponse>("/api/public/status").then(setStatus).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (step !== "success") return;
    setSuccessTick(5);
    const timer = setInterval(() => {
      setSuccessTick((value) => {
        if (value <= 1) {
          clearInterval(timer);
          resetFlow();
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [step]);

  function resetFlow() {
    setStep("verify");
    setSession(null);
    setBallot(null);
    setToken("");
    setSelections({});
    setPositionIndex(0);
    setVerifyForm(getNextVerifyForm(lastVoter));
    setError("");
    setConfirmOpen(false);
    setStudentLookupEmpty(false);
  }

  async function verifyStudent(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setStudentLookupEmpty(false);
    try {
      const response = await apiFetch<VerifyResponse>("/api/public/verify-student", {
        method: "POST",
        body: JSON.stringify(verifyForm)
      });
      setSession(response);
      if (response.absent) {
        setStep("absent");
        return;
      }
      setToken(response.token ?? "");

      const ballotData = await apiFetch<BallotResponse>(`/api/public/ballot?token=${response.token}`);
      setBallot(ballotData);

      setSelections(
        ballotData.positions.reduce<Record<string, string>>((acc, position) => {
          acc[position.id] = "";
          return acc;
        }, {})
      );
      setPositionIndex(0);
      setDirection(1);
      setStep("voting");
    } catch (err) {
      const message = err instanceof Error ? err.message.toLowerCase() : "";
      if (message.includes("class and section combination not found") || message.includes("roll number must be between")) {
        setError("");
        setStudentLookupEmpty(true);
      } else {
        setError(err instanceof Error ? err.message : "Verification failed");
      }
    } finally {
      setLoading(false);
    }
  }

  function goToPosition(index: number) {
    setDirection(index > positionIndex ? 1 : -1);
    setPositionIndex(index);
  }

  function selectCandidate(positionId: string, candidateId: string) {
    setSelections((prev) => ({ ...prev, [positionId]: candidateId }));
  }

  function submitReview() {
    setConfirmOpen(true);
  }

  async function finalizeVote() {
    if (!ballot) return;
    setConfirmOpen(false);
    setLoading(true);
    setError("");
    try {
      await apiFetch("/api/public/submit", {
        method: "POST",
        body: JSON.stringify({
          token,
          selections: Object.entries(selections).map(([positionId, candidateId]) => ({
            positionId,
            candidateId
          }))
        })
      });
      if (ballot) {
        setLastVoter({ grade: ballot.student.grade, section: ballot.student.section, rollNumber: ballot.student.rollNumber });
      }
      setStep("success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Vote submission failed");
      setStep("voting");
    } finally {
      setLoading(false);
    }
  }

  const positions = ballot?.positions ?? [];
  const totalPositions = positions.length;
  const currentPosition = positions[positionIndex];
  const isLastPage = positionIndex === totalPositions - 1;
  const progressPercent = totalPositions > 0 ? ((positionIndex + 1) / totalPositions) * 100 : 0;
  const canProceed = currentPosition ? Boolean(selections[currentPosition.id]) : false;

  const canReview = useMemo(
    () => positions.every((position) => selections[position.id]),
    [selections, positions]
  );

  const reviewSummary = ballot
    ? ballot.positions.map((position) => ({
        position,
        candidate: position.candidates.find((candidate) => candidate.id === selections[position.id]) ?? null
      }))
    : [];

  return (
    <Layout electionStatus={status ? { status: status.status, resultsPublished: status.resultsPublished } : undefined}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold text-primary tracking-tight">Voting Station</h1>
            <p className="mt-2 text-sm text-slate-500">
              Select class, section, and roll number. Mark the student present to proceed to ballot.
            </p>
          </div>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-3 rounded-xl bg-danger-50 px-4 py-3 text-sm text-danger-700"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </motion.div>
        )}

      {step === "verify" ? (
        studentLookupEmpty ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <EmptyState
              icon={<UserCheck className="w-8 h-8" />}
              title="No Students Found"
              description="We could not find a matching student for the class, section, and roll number you entered. Please verify the details and try again."
              action={{
                label: "Check Again",
                onClick: resetFlow,
                variant: "primary"
              }}
            />
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
            className="grid place-items-center"
          >
            <Card className="w-full max-w-xl p-8">
              <div className="flex items-center justify-center mb-6">
                <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/5">
                  <UserCheck className="w-8 h-8 text-accent" />
                </div>
              </div>
              <div className="text-center">
                <div className="section-label mb-2">Student Verification</div>
                <h2 className="mt-2 text-3xl font-semibold text-primary tracking-tight">Enter class, section, and roll number</h2>
                <p className="mt-3 text-sm text-slate-500">Verify student identity to proceed with voting</p>
              </div>
              <form className="mt-8 space-y-5" onSubmit={verifyStudent}>
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Class</label>
                  <div className="relative">
                    <GraduationCap className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <select
                      value={String(verifyForm.grade)}
                      onChange={(e) => setVerifyForm((prev) => ({ ...prev, grade: Number(e.target.value) }))}
                      className="input-base pl-12"
                    >
                      {[6, 7, 8, 9, 10].map((grade) => (
                        <option key={grade} value={grade}>
                          Class {grade}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Section</label>
                  <input
                    className="input-base"
                    placeholder="e.g. A"
                    value={verifyForm.section}
                    onChange={(e) => setVerifyForm((prev) => ({ ...prev, section: e.target.value.toUpperCase() }))}
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Roll Number</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="number"
                      min={1}
                      className="input-base pl-12"
                      placeholder="1"
                      value={verifyForm.rollNumber}
                      onChange={(e) => setVerifyForm((prev) => ({ ...prev, rollNumber: Math.max(1, Number(e.target.value)) }))}
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Attendance</label>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setVerifyForm((prev) => ({ ...prev, isPresent: true }))}
                      className={`flex-1 rounded-xl border p-3 text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2 ${
                        verifyForm.isPresent
                          ? "border-success bg-success-50 text-success-700 shadow-sm"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Present
                    </button>
                    <button
                      type="button"
                      onClick={() => setVerifyForm((prev) => ({ ...prev, isPresent: false }))}
                      className={`flex-1 rounded-xl border p-3 text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2 ${
                        !verifyForm.isPresent
                          ? "border-danger bg-danger-50 text-danger-700 shadow-sm"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      <AlertCircle className="w-4 h-4" />
                      Absent
                    </button>
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button type="submit" disabled={loading} rightIcon={<ArrowRight className="w-4 h-4" />}>
                    {loading ? "Verifying..." : "Verify Student"}
                  </Button>
                </div>
              </form>
            </Card>
          </motion.div>
        )
      ) : null}

      {step === "absent" && session ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }} 
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
        >
          <Card className="grid min-h-[20vh] place-items-center p-10 text-center">
            <div>
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-warning/10">
                <AlertCircle className="w-8 h-8 text-warning" />
              </div>
              <h2 className="text-3xl font-semibold text-primary tracking-tight">Marked as Absent</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-500">
                Class {session.student.grade}, Section {session.student.section}, Roll {session.student.rollNumber} has been marked absent.
              </p>
              <div className="mt-6">
                <Button onClick={resetFlow} leftIcon={<RefreshCw className="w-4 h-4" />}>
                  Next Student
                </Button>
              </div>
            </div>
          </Card>
        </motion.div>
      ) : null}

      {step === "voting" && ballot && currentPosition ? (
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent/5">
                  <VoteIcon className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">
                    {ballot.election.title}
                  </p>
                  <p className="text-sm text-slate-600">
                    Class {ballot.student.grade} &middot; Section {ballot.student.section} &middot; Roll {ballot.student.rollNumber}
                  </p>
                </div>
              </div>
              <div className="text-xs text-slate-400 font-mono">
                Position {positionIndex + 1} of {totalPositions}
              </div>
            </div>
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                <span>Voting Progress</span>
                <span>{Math.round(progressPercent)}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
                  className="h-full rounded-full bg-accent"
                />
              </div>
            </div>
          </Card>

          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentPosition.id}
              custom={direction}
              variants={pageVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
            >
              <Card className="p-6 md:p-8">
                <div className="text-center mb-6">
                  <div className="section-label mb-2">Select your candidate</div>
                  <h2 className="text-3xl font-semibold text-primary tracking-tight">{currentPosition.name}</h2>
                  {currentPosition.description && (
                    <p className="mt-2 text-sm text-slate-500 max-w-lg mx-auto">{currentPosition.description}</p>
                  )}
                </div>

                <div className="grid gap-4 md:grid-cols-2 max-w-2xl mx-auto">
                  {currentPosition.candidates.map((candidate) => {
                    const active = selections[currentPosition.id] === candidate.id;
                    return (
                      <button
                        key={candidate.id}
                        type="button"
                        onClick={() => selectCandidate(currentPosition.id, candidate.id)}
                        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") selectCandidate(currentPosition.id, candidate.id); }}
                        className={`rounded-xl border-2 p-5 text-left transition-all duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/30 ${
                          active
                            ? "border-accent bg-accent/5 shadow-glow-sm"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-soft hover:-translate-y-0.5"
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-slate-200">
                            {candidate.photoUrl ? (
                              <img src={candidate.photoUrl} alt={candidate.name} className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-slate-400">
                                <User className="w-8 h-8" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold text-primary text-lg">{candidate.name}</div>
                            <div className="mt-1 text-sm text-slate-500 line-clamp-2">{candidate.bio ?? "No biography provided."}</div>
                          </div>
                          {active && (
                            <div className="flex-shrink-0">
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent">
                                <CheckCircle2 className="w-5 h-5 text-white" />
                              </div>
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </Card>
            </motion.div>
          </AnimatePresence>

          <div className="flex justify-between items-center">
            <div>
              {positionIndex > 0 && (
                <Button variant="ghost" onClick={() => goToPosition(positionIndex - 1)} leftIcon={<ArrowLeft className="w-4 h-4" />}>
                  Previous
                </Button>
              )}
            </div>
            <div>
              {!isLastPage ? (
                <Button disabled={!canProceed} onClick={() => goToPosition(positionIndex + 1)} rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Next
                </Button>
              ) : (
                <Button disabled={!canProceed} onClick={() => { setDirection(1); setStep("review"); }} rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Review Votes
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {step === "review" && ballot ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Card className="p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent/5">
                <VoteIcon className="w-6 h-6 text-accent" />
              </div>
              <div>
                <div className="section-label mb-1">Review Your Ballot</div>
                <h2 className="mt-1 text-2xl font-semibold text-primary tracking-tight">Please confirm your selections before submission</h2>
              </div>
            </div>

            <div className="space-y-3">
              {reviewSummary.map(({ position, candidate }, index) => (
                <div key={position.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-mono text-slate-400 w-6 flex-shrink-0">#{index + 1}</span>
                    <div>
                      <div className="text-sm font-semibold text-slate-500">{position.name}</div>
                      <div className="flex items-center gap-2 mt-1">
                        {candidate ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
                            <span className="text-base font-medium text-primary">{candidate.name}</span>
                          </>
                        ) : (
                          <span className="text-sm text-danger-500">No selection</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setPositionIndex(index);
                      setDirection(-1);
                      setStep("voting");
                    }}
                    leftIcon={<Edit className="w-4 h-4" />}
                  >
                    Edit
                  </Button>
                </div>
              ))}
            </div>

            <div className="mt-8 flex justify-between items-center">
              <Button variant="ghost" onClick={() => { setDirection(-1); setStep("voting"); }} leftIcon={<ArrowLeft className="w-4 h-4" />}>
                Back to Voting
              </Button>
              <Button variant="secondary" onClick={submitReview} disabled={!canReview} rightIcon={<ArrowRight className="w-4 h-4" />}>
                Submit Ballot
              </Button>
            </div>
          </Card>
        </motion.div>
      ) : null}

      {step === "success" ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
        >
          <Card className="grid min-h-[40vh] place-items-center p-10 text-center">
            <div>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200, damping: 15 }}
                className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-success/10"
              >
                <CheckCircle2 className="w-10 h-10 text-success" />
              </motion.div>
              <h2 className="text-3xl font-semibold text-primary tracking-tight">Thank You</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-500">Your vote has been recorded successfully.</p>
              <p className="mt-2 text-sm text-slate-400">Returning to verification screen in {successTick} seconds.</p>
            </div>
          </Card>
        </motion.div>
      ) : null}

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Ballot Submission"
        description="You are about to submit your ballot. Once submitted, your votes cannot be changed. Are you sure?"
        confirmLabel="Submit Ballot"
        onConfirm={finalizeVote}
        onCancel={() => setConfirmOpen(false)}
      />
      </div>
    </Layout>
  );
}