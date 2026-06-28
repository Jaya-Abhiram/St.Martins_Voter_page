import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { apiFetch } from "../lib/api";
import { Badge, Card, StatCard } from "../components/ui";
import { Layout } from "../components/Layout";
import { EmptyState } from "../components/EmptyState";
import { Users, BarChart3, Trophy, Clock, AlertCircle, CheckCircle2, Award, Vote, School, Scale } from "lucide-react";
import { processPositions, detectTies } from "../lib/tieDetection";

type StatusResponse = {
  status: string;
  resultsPublished: boolean;
  title: string | null;
  message: string;
  totalStudents: number;
  votedStudents: number;
  participationPercentage: number;
};

type ResultResponse = {
  election: {
    id: string;
    title: string;
    status: string;
  };
  positions: Array<{
    id: string;
    name: string;
    description: string | null;
    totalVotes: number;
    winners: Array<{
      id: string;
      name: string;
      bio: string | null;
      photoUrl: string | null;
      order: number;
      votes: number;
      percentage: number;
      isWinner: boolean;
    }>;
    candidates: Array<{
      id: string;
      name: string;
      bio: string | null;
      photoUrl: string | null;
      order: number;
      votes: number;
      percentage: number;
      isWinner: boolean;
    }>;
  }>;
};

const statusConfig: Record<string, { label: string; variant: "success" | "warning" | "danger" | "accent" | "default"; icon: typeof Clock }> = {
  DRAFT: { label: "Not Started", variant: "default", icon: Clock },
  LIVE: { label: "Voting in Progress", variant: "success", icon: Vote },
  ENDED: { label: "Voting Ended", variant: "warning", icon: Clock },
  PUBLISHED: { label: "Results Published", variant: "accent", icon: Trophy },
};

export function ParentsPage() {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [results, setResults] = useState<ResultResponse | null>(null);
  const [error, setError] = useState("");

  async function loadData() {
    setError("");
    try {
      const statusResponse = await apiFetch<StatusResponse>("/api/public/status");
      setStatus(statusResponse);

      if (!statusResponse.resultsPublished) {
        setResults(null);
        return;
      }

      try {
        const resultsResponse = await apiFetch<ResultResponse>("/api/public/results");
        setResults(resultsResponse);
      } catch (resultsError) {
        const message = resultsError instanceof Error ? resultsError.message : "";
        if (message.includes("Results are not available yet.")) {
          setResults(null);
          return;
        }
        throw resultsError;
      }
    } catch (err) {
      setResults(null);
      setError(err instanceof Error ? err.message : "Results unavailable");
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const cfg = status ? statusConfig[status.status] : null;

  const tieInfo = useMemo(() => results ? detectTies(results.positions) : { hasTie: false, tiedPositionNames: [] }, [results]);

  const processedPositions = useMemo(() => results ? processPositions(results.positions) : [], [results]);

  return (
    <Layout electionStatus={status ? { status: status.status, resultsPublished: status.resultsPublished } : undefined}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold text-primary tracking-tight">Parents Portal</h1>
            <p className="mt-2 text-sm text-slate-500">
              Public status during voting and professional results once the principal publishes them.
            </p>
          </div>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-3 rounded-xl bg-warning-50 px-4 py-3 text-sm text-warning-700"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </motion.div>
        )}

        {status && (
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="p-5">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/5">
                  <School className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Election</p>
                  <p className="text-sm font-semibold text-primary">{status.title ?? "Not configured"}</p>
                </div>
              </div>
              <div className="mt-3">
                {cfg && (
                  <Badge variant={cfg.variant}>
                    <span className="flex items-center gap-1.5">
                      <cfg.icon className="w-3.5 h-3.5" />
                      {cfg.label}
                    </span>
                  </Badge>
                )}
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent/5">
                  <Users className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Voter Participation</p>
                  <p className="text-sm font-semibold text-primary">
                    {status.votedStudents} of {status.totalStudents} students
                  </p>
                </div>
              </div>
              {status.totalStudents > 0 && (
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span>Progress</span>
                    <span>{status.participationPercentage}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(status.participationPercentage, 3)}%` }}
                      transition={{ duration: 1, ease: [0.25, 0.1, 0.25, 1] }}
                      className="h-full rounded-full bg-accent"
                    />
                  </div>
                </div>
              )}
            </Card>

            <Card className="p-5">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-warning-50">
                  <BarChart3 className="w-5 h-5 text-warning-700" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Status</p>
                  <p className="text-sm font-semibold text-primary">{status.message}</p>
                </div>
              </div>
            </Card>
          </div>
        )}

      {!status?.resultsPublished ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
        >
          <Card className="grid min-h-[30vh] place-items-center text-center">
            <div>
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-accent/5">
                <Clock className="w-10 h-10 text-accent" />
              </div>
              <h2 className="text-3xl font-semibold text-primary tracking-tight">{status?.message ?? "Voting is currently in progress."}</h2>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-500">
                Results stay hidden until the principal publishes them, ensuring a controlled and secure election process.
              </p>
            </div>
          </Card>
        </motion.div>
      ) : null}

      {status?.resultsPublished && (!results || results.positions.length === 0) ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
        >
          <EmptyState
            icon={<Trophy className="w-8 h-8" />}
            title="No Results Yet"
            description="The election results are not ready to display yet. Once the principal publishes them, winners, vote counts, and percentages will appear here."
            action={{
              label: "Refresh Results",
              onClick: loadData,
              variant: "primary"
            }}
          />
        </motion.div>
      ) : null}

      {results && results.positions.length > 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-6"
        >
          <div className="grid gap-4 md:grid-cols-3">
            <StatCard label="Election" value={results.election.title} hint="Official election results" />
            <StatCard
              label="Positions"
              value={results.positions.length}
              hint="Professional results with winners and vote percentages"
              trend="up"
            />
            <StatCard label="Status" value={results.election.status} hint={results.election.status === "PUBLISHED" ? "Results published" : "Election status"} />
          </div>

          {tieInfo.hasTie && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-amber-200 bg-amber-50 p-6 shadow-soft-lg"
            >
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100">
                  <Scale className="w-6 h-6 text-amber-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-amber-800">Tie Detected</h3>
                  <p className="mt-2 text-sm leading-relaxed text-amber-700">
                    Two or more candidates are currently tied for first place in the following positions:
                  </p>
                  <ul className="mt-2 space-y-1">
                    {tieInfo.tiedPositionNames.map((name) => (
                      <li key={name} className="flex items-center gap-2 text-sm font-medium text-amber-800">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                        {name}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-sm text-amber-600">
                    The final decision will be made by the Principal according to the school's election rules.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          <div className="space-y-6">
            {processedPositions.map((position, index) => (
              <motion.div
                key={position.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1, duration: 0.3 }}
              >
                <Card>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent/5">
                        <Trophy className="w-6 h-6 text-accent" />
                      </div>
                      <div>
                        <h3 className="text-2xl font-semibold text-primary tracking-tight">{position.name}</h3>
                        <p className="mt-1 text-sm text-slate-500">{position.description ?? "Election results"}</p>
                      </div>
                    </div>
                    <Badge variant="accent">{position.totalVotes} total votes</Badge>
                  </div>

                <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {position.candidates.map((candidate) => {
                    const isTop = candidate.rank === 1 && candidate.votes > 0;
                    const hasTieInPosition = position.hasTie && isTop;

                    const borderClass = hasTieInPosition
                      ? "border-amber-300 bg-amber-50/80 shadow-soft-lg"
                      : isTop && !position.hasTie
                        ? "border-success bg-success/50 shadow-soft-lg"
                        : "border-slate-200 bg-white hover:shadow-soft";

                    return (
                      <div
                        key={candidate.id}
                        className={`rounded-xl border p-5 transition-all duration-300 ${borderClass}`}
                      >
                        <div className="flex items-start gap-4">
                          <div className="h-16 w-16 overflow-hidden rounded-xl bg-slate-200 flex-shrink-0">
                            {candidate.photoUrl ? (
                              <img src={candidate.photoUrl} alt={candidate.name} className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-slate-400">
                                <Users className="w-8 h-8" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <div className="font-semibold text-primary truncate">{candidate.name}</div>
                              {hasTieInPosition && (
                                <Award className="w-5 h-5 text-amber-500 flex-shrink-0" />
                              )}
                              {isTop && !position.hasTie && (
                                <Award className="w-5 h-5 text-success flex-shrink-0" />
                              )}
                            </div>
                            <div className="mt-1 text-sm text-slate-500 truncate">{candidate.bio ?? "No bio provided."}</div>
                          </div>
                        </div>
                        <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
                          <span className="font-mono font-semibold text-slate-500">#{candidate.rank}</span>
                        </div>
                        <div className="mt-4">
                          <div className="flex items-center justify-between text-sm mb-2">
                            <span className="text-slate-500">Vote share</span>
                            <span className="font-semibold text-primary">{candidate.percentage}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.max(candidate.percentage, 5)}%` }}
                              transition={{ duration: 1, ease: [0.25, 0.1, 0.25, 1] }}
                              className={`h-full rounded-full ${
                                hasTieInPosition
                                  ? "bg-amber-400"
                                  : isTop && !position.hasTie
                                    ? "bg-success"
                                    : "bg-accent"
                              }`}
                            />
                          </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between">
                          <div className="text-sm font-medium text-slate-600">
                            {hasTieInPosition ? (
                              <span className="flex items-center gap-1 text-amber-600">
                                <Scale className="w-4 h-4" />
                                Joint Leader
                              </span>
                            ) : isTop && !position.hasTie ? (
                              <span className="flex items-center gap-1 text-success">
                                <CheckCircle2 className="w-4 h-4" />
                                Winner
                              </span>
                            ) : (
                              "Contender"
                            )}
                          </div>
                          <div className="text-sm text-slate-500">
                            {candidate.votes} votes
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>
      ) : null}
      </div>
    </Layout>
  );
}