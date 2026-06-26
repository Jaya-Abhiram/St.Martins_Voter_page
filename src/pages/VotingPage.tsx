import { useEffect, useMemo, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { apiFetch } from "../lib/api";
import { Badge, Button, Card, Input, Select, TopBar } from "../components/ui";
import { ConfirmDialog } from "../components/ConfirmDialog";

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

export function VotingPage() {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [step, setStep] = useState<"verify" | "absent" | "ballot" | "review" | "success">("verify");
  const [verifyForm, setVerifyForm] = useState(emptyVerify);
  const [session, setSession] = useState<VerifyResponse | null>(null);
  const [ballot, setBallot] = useState<BallotResponse | null>(null);
  const [token, setToken] = useState("");
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [successTick, setSuccessTick] = useState(0);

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
    setVerifyForm(emptyVerify);
    setError("");
    setConfirmOpen(false);
  }

  async function verifyStudent(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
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
        ballotData.positions.reduce<Record<string, string>>((accumulator, position) => {
          accumulator[position.id] = "";
          return accumulator;
        }, {})
      );
      setStep("ballot");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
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
      setStep("success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Vote submission failed");
      setStep("ballot");
    } finally {
      setLoading(false);
    }
  }

  const canReview = useMemo(
    () => ballot?.positions.every((position) => selections[position.id]) ?? false,
    [selections, ballot]
  );

  const reviewSummary = ballot
    ? ballot.positions.map((position) => ({
        position,
        candidate: position.candidates.find((candidate) => candidate.id === selections[position.id]) ?? null
      }))
    : [];

  return (
    <div className="space-y-6">
      <TopBar
        title="Voting Station"
        subtitle="Select class, section, and roll number. Mark the student present to proceed to ballot."
        action={status ? <Badge tone={status.resultsPublished ? "accent" : "warning"}>{status.message}</Badge> : null}
      />

      {error ? <div className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

      {step === "verify" ? (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="grid place-items-center">
          <Card className="w-full max-w-xl p-8">
            <div className="section-label">Student Verification</div>
            <h2 className="mt-3 text-3xl font-semibold text-navy">Enter class, section, and roll number</h2>
            <form className="mt-8 space-y-4" onSubmit={verifyStudent}>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Class</label>
                <Select
                  value={String(verifyForm.grade)}
                  onChange={(e) => setVerifyForm((prev) => ({ ...prev, grade: Number(e.target.value) }))}
                >
                  {[6, 7, 8, 9, 10].map((grade) => (
                    <option key={grade} value={grade}>
                      Class {grade}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Section</label>
                <Input
                  placeholder="e.g. A"
                  value={verifyForm.section}
                  onChange={(e) => setVerifyForm((prev) => ({ ...prev, section: e.target.value.toUpperCase() }))}
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Roll Number</label>
                <Input
                  type="number"
                  min={1}
                  placeholder="1"
                  value={verifyForm.rollNumber}
                  onChange={(e) => setVerifyForm((prev) => ({ ...prev, rollNumber: Math.max(1, Number(e.target.value)) }))}
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Attendance</label>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setVerifyForm((prev) => ({ ...prev, isPresent: true }))}
                    className={`flex-1 rounded-2xl border p-3 text-sm font-medium transition ${
                      verifyForm.isPresent
                        ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    Present
                  </button>
                  <button
                    type="button"
                    onClick={() => setVerifyForm((prev) => ({ ...prev, isPresent: false }))}
                    className={`flex-1 rounded-2xl border p-3 text-sm font-medium transition ${
                      !verifyForm.isPresent
                        ? "border-rose-400 bg-rose-50 text-rose-800"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    Absent
                  </button>
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={loading}>
                  {loading ? "Verifying..." : "Verify Student"}
                </Button>
              </div>
            </form>
          </Card>
        </motion.div>
      ) : null}

      {step === "absent" && session ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Card className="grid min-h-[20vh] place-items-center p-10 text-center">
            <div>
              <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-amber-100 text-2xl text-amber-700">
                i
              </div>
              <h2 className="text-3xl font-semibold text-navy">Marked as Absent</h2>
              <p className="mt-3 text-sm text-slate-600">
                Class {session.student.grade}, Section {session.student.section}, Roll {session.student.rollNumber} has been marked absent.
              </p>
              <div className="mt-6">
                <Button onClick={resetFlow}>Next Student</Button>
              </div>
            </div>
          </Card>
        </motion.div>
      ) : null}

      {step === "ballot" && ballot ? (
        <div className="space-y-6">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="section-label">Ballot Ready</div>
                <h2 className="mt-2 text-2xl font-semibold text-navy">{ballot.election.title}</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Class {ballot.student.grade}, Section {ballot.student.section}, Roll {ballot.student.rollNumber}
                </p>
              </div>
              <Badge tone="accent">{ballot.positions.length} positions</Badge>
            </div>
          </Card>

          <div className="grid gap-5">
            {ballot.positions.map((position) => (
              <Card key={position.id}>
                <h3 className="text-lg font-semibold text-navy">{position.name}</h3>
                <p className="mt-1 text-sm text-slate-500">{position.description ?? "Select one candidate."}</p>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {position.candidates.map((candidate) => {
                    const active = selections[position.id] === candidate.id;
                    return (
                      <button
                        key={candidate.id}
                        type="button"
                        onClick={() => setSelections((prev) => ({ ...prev, [position.id]: candidate.id }))}
                        className={`rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 ${
                          active ? "border-accent bg-blue-50 ring-4 ring-accent/10" : "border-slate-200 bg-white"
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="h-14 w-14 overflow-hidden rounded-2xl bg-slate-200">
                            {candidate.photoUrl ? (
                              <img src={candidate.photoUrl} alt={candidate.name} className="h-full w-full object-cover" />
                            ) : null}
                          </div>
                          <div>
                            <div className="font-semibold text-navy">{candidate.name}</div>
                            <div className="mt-1 text-sm text-slate-500">{candidate.bio ?? "No biography provided."}</div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>

          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={resetFlow}>
              Reset
            </Button>
            <Button variant="secondary" disabled={!canReview} onClick={() => setStep("review")}>
              Review Votes
            </Button>
          </div>
        </div>
      ) : null}

      {step === "review" && ballot ? (
        <Card className="p-8">
          <div className="section-label">Review Votes</div>
          <h2 className="mt-3 text-3xl font-semibold text-navy">Please confirm the ballot before submission</h2>
          <div className="mt-6 space-y-3">
            {reviewSummary.map(({ position, candidate }) => (
              <div key={position.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-sm font-semibold text-slate-500">{position.name}</div>
                <div className="mt-1 text-base text-navy">{candidate?.name ?? "No selection"}</div>
              </div>
            ))}
          </div>
          <div className="mt-8 flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setStep("ballot")}>
              Edit Ballot
            </Button>
            <Button variant="secondary" onClick={submitReview} disabled={!canReview}>
              Submit Votes
            </Button>
          </div>
        </Card>
      ) : null}

      {step === "success" ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Card className="grid min-h-[40vh] place-items-center p-10 text-center">
            <div>
              <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-2xl text-emerald-700">
                ✓
              </div>
              <h2 className="text-3xl font-semibold text-navy">Thank You</h2>
              <p className="mt-3 text-sm text-slate-600">Your vote has been recorded successfully.</p>
              <p className="mt-2 text-sm text-slate-500">Returning to verification screen in {successTick} seconds.</p>
            </div>
          </Card>
        </motion.div>
      ) : null}

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm submission"
        description="This will permanently store the votes for the current student and immediately mark the student as voted."
        confirmLabel="Submit Now"
        onConfirm={finalizeVote}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}