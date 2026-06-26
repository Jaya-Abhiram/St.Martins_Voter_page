import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { apiFetch } from "../lib/api";
import { Badge, Card, StatCard, TopBar } from "../components/ui";

type StatusResponse = {
  status: string;
  resultsPublished: boolean;
  title: string | null;
  message: string;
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

export function ParentsPage() {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [results, setResults] = useState<ResultResponse | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<StatusResponse>("/api/public/status").then(setStatus).catch(() => undefined);
    apiFetch<ResultResponse>("/api/public/results")
      .then(setResults)
      .catch((err) => setError(err instanceof Error ? err.message : "Results unavailable"));
  }, []);

  return (
    <div className="space-y-6">
      <TopBar
        title="Parents Portal"
        subtitle="Public status during voting and professional results once the principal publishes them."
        action={status ? <Badge tone={status.resultsPublished ? "success" : "warning"}>{status.message}</Badge> : null}
      />

      {error ? <div className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</div> : null}

      {!status?.resultsPublished ? (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="grid min-h-[40vh] place-items-center text-center">
            <div>
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-2xl text-accent">
                i
              </div>
              <h2 className="text-3xl font-semibold text-navy">{status?.message ?? "Voting is currently in progress."}</h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
                Results stay hidden until the principal publishes them, ensuring a controlled and secure election process.
              </p>
            </div>
          </Card>
        </motion.div>
      ) : null}

      {results ? (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <StatCard label="Election" value={results.election.title} />
            <StatCard
              label="Positions"
              value={results.positions.length}
              hint="Professional results with winners and vote percentages"
            />
            <StatCard label="Status" value={results.election.status} />
          </div>

          <div className="space-y-5">
            {results.positions.map((position) => (
              <Card key={position.id}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-2xl font-semibold text-navy">{position.name}</h3>
                    <p className="mt-1 text-sm text-slate-500">{position.description ?? "Election results"}</p>
                  </div>
                  <Badge tone="accent">{position.totalVotes} total votes</Badge>
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {position.candidates.map((candidate) => (
                    <div
                      key={candidate.id}
                      className={`rounded-2xl border p-4 ${candidate.isWinner ? "border-emerald-300 bg-emerald-50" : "border-slate-200 bg-white"}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="h-16 w-16 overflow-hidden rounded-2xl bg-slate-200">
                          {candidate.photoUrl ? (
                            <img src={candidate.photoUrl} alt={candidate.name} className="h-full w-full object-cover" />
                          ) : null}
                        </div>
                        <div className="flex-1">
                          <div className="font-semibold text-navy">{candidate.name}</div>
                          <div className="mt-1 text-sm text-slate-500">{candidate.bio ?? "No bio provided."}</div>
                        </div>
                      </div>
                      <div className="mt-4 flex items-center justify-between text-sm">
                        <span className="text-slate-500">Winning share</span>
                        <span className="font-semibold text-navy">{candidate.percentage}%</span>
                      </div>
                      <div className="mt-2 h-2 rounded-full bg-slate-200">
                        <div
                          className="h-2 rounded-full bg-accent transition-all"
                          style={{ width: `${Math.max(candidate.percentage, 5)}%` }}
                        />
                      </div>
                      <div className="mt-3 text-sm font-medium text-slate-600">
                        {candidate.isWinner ? "Winner" : "Contender"}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
