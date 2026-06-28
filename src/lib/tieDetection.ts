export type TieInfo = {
  hasTie: boolean;
  tiedPositionNames: string[];
};

export type CandidateWithRank = {
  id: string;
  name: string;
  bio: string | null;
  photoUrl: string | null;
  order: number;
  votes: number;
  percentage: number;
  isWinner: boolean;
  rank: number;
  isTied: boolean;
};

export type PositionWithTies = {
  id: string;
  name: string;
  description: string | null;
  totalVotes: number;
  hasTie: boolean;
  winners: CandidateWithRank[];
  candidates: CandidateWithRank[];
};

type RawCandidate = {
  id: string;
  name: string;
  bio: string | null;
  photoUrl: string | null;
  order: number;
  votes: number;
  percentage: number;
  isWinner: boolean;
};

type RawPosition = {
  id: string;
  name: string;
  description: string | null;
  totalVotes: number;
  winners: RawCandidate[];
  candidates: RawCandidate[];
};

function computeRanks(candidates: RawCandidate[]): CandidateWithRank[] {
  const sorted = [...candidates].sort((a, b) => b.votes - a.votes);

  const ranked: CandidateWithRank[] = [];
  let currentRank = 1;

  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i].votes < sorted[i - 1].votes) {
      currentRank = i + 1;
    }

    ranked.push({
      ...sorted[i],
      rank: currentRank,
      isTied: i > 0 && sorted[i].votes === sorted[i - 1].votes ||
        i < sorted.length - 1 && sorted[i].votes === sorted[i + 1].votes
    });
  }

  const rankMap = new Map(ranked.map((c) => [c.id, c]));
  return candidates.map((c) => rankMap.get(c.id)!);
}

export function processPositions(positions: RawPosition[]): PositionWithTies[] {
  return positions.map((position) => {
    const candidates = computeRanks(position.candidates);

    const highestVotes = Math.max(...candidates.map((c) => c.votes), 0);
    const topCandidates = candidates.filter((c) => c.votes === highestVotes && highestVotes > 0);
    const hasTie = topCandidates.length > 1;

    const winners = candidates.filter((c) => c.rank === 1 && c.votes > 0);

    return {
      ...position,
      hasTie,
      winners,
      candidates
    };
  });
}

export function detectTies(positions: RawPosition[]): TieInfo {
  const processed = processPositions(positions);
  const tiedPositions = processed.filter((p) => p.hasTie);
  return {
    hasTie: tiedPositions.length > 0,
    tiedPositionNames: tiedPositions.map((p) => p.name)
  };
}

export function hasAnyTie(positions: RawPosition[]): boolean {
  return detectTies(positions).hasTie;
}