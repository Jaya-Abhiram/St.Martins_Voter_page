import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Button, Card, Input, Select, StatCard, Textarea, Badge, TopBar } from "../components/ui";
import { apiFetch } from "../lib/api";

type Election = {
  id: string;
  title: string;
  description: string | null;
  status: "DRAFT" | "LIVE" | "ENDED" | "PUBLISHED";
  resultsPublished: boolean;
  startedAt: string | null;
  endedAt: string | null;
  publishedAt: string | null;
};

type Position = {
  id: string;
  name: string;
  description: string | null;
  order: number;
  candidates: Candidate[];
};

type Candidate = {
  id: string;
  positionId: string;
  name: string;
  bio: string | null;
  photoUrl: string | null;
  order: number;
};

type Dashboard = {
  election: Election;
  totals: {
    totalStudents: number;
    votedStudents: number;
    totalPositions: number;
    totalCandidates: number;
    participationPercentage: number;
  };
};

export function PrincipalDashboardPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [election, setElection] = useState<Election | null>(null);
  const [positions, setPositions] = useState<Position[]>([]);
  const [selectedPositionId, setSelectedPositionId] = useState("");
  const [editingPositionId, setEditingPositionId] = useState<string | null>(null);
  const [editingCandidateId, setEditingCandidateId] = useState<string | null>(null);
  const [electionForm, setElectionForm] = useState({ title: "", description: "" });
  const [positionForm, setPositionForm] = useState({ name: "", description: "", order: 0 });
  const [candidateForm, setCandidateForm] = useState({
    positionId: "",
    name: "",
    bio: "",
    order: 0
  });
  const [candidatePhoto, setCandidatePhoto] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState("");
  const [grades, setGrades] = useState<Array<{ id: string; name: number; sections: Array<{ id: string; name: string; studentCount: number }> }>>([]);
  const [gradeForm, setGradeForm] = useState({ name: 6 });
  const [sectionForm, setSectionForm] = useState({ name: "", studentCount: 40 });
  const [editingSection, setEditingSection] = useState<{ id: string; gradeId: string } | null>(null);
  const [showGradeForm, setShowGradeForm] = useState(false);
  const [showSectionForm, setShowSectionForm] = useState(false);
  const [sectionGradeId, setSectionGradeId] = useState("");
  const isDraft = election?.status === "DRAFT";

  async function loadData() {
    setLoadError("");
    try {
      const [dash, elect, positionList, gradesList] = await Promise.all([
        apiFetch<Dashboard>("/api/principal/dashboard"),
        apiFetch<Election>("/api/principal/election"),
        apiFetch<Position[]>("/api/principal/positions"),
        apiFetch<Array<{ id: string; name: number; sections: Array<{ id: string; name: string; studentCount: number }> }>>("/api/principal/grades")
      ]);

      setDashboard(dash);
      setElection(elect);
      setElectionForm({
        title: elect.title,
        description: elect.description ?? ""
      });
      setPositions(positionList);
      setGrades(gradesList);
      setSelectedPositionId((prev) => (positionList.some((position) => position.id === prev) ? prev : positionList[0]?.id || ""));
      setCandidateForm((prev) => ({
        ...prev,
        positionId: positionList.some((position) => position.id === prev.positionId) ? prev.positionId : positionList[0]?.id || ""
      }));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    apiFetch("/api/principal/me")
      .then(() => loadData())
      .catch(() => navigate("/principal/login", { replace: true }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  const selectedPosition = useMemo(
    () => positions.find((position) => position.id === selectedPositionId) ?? null,
    [positions, selectedPositionId]
  );

  function resetPositionForm() {
    setEditingPositionId(null);
    setPositionForm({ name: "", description: "", order: positions.length });
  }

  function resetCandidateForm() {
    setEditingCandidateId(null);
    setCandidatePhoto(null);
    setCandidateForm({
      positionId: selectedPositionId || positions[0]?.id || "",
      name: "",
      bio: "",
      order: 0
    });
  }

  async function submitElection() {
    if (!election) return;
    try {
      const updated = await apiFetch<Election>(`/api/principal/election/${election.id}`, {
        method: "PUT",
        body: JSON.stringify(electionForm)
      });
      setElection(updated);
      setMessage("Election updated.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to update election");
    }
  }

  async function toggleElection(action: "start" | "end" | "publish") {
    if (!election) return;
    try {
      const updated = await apiFetch<Election>(`/api/principal/election/${election.id}/${action}`, {
        method: "POST"
      });
      setElection(updated);
      setMessage(`Election ${action}ed successfully.`);
      await loadData();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Election action failed");
    }
  }

  async function createNewDraft() {
    await apiFetch("/api/principal/election", {
      method: "POST",
      body: JSON.stringify({
        title: "School Election",
        description: ""
      })
    });
    setMessage("New draft election created.");
    await loadData();
  }

  async function submitPosition(event: FormEvent) {
    event.preventDefault();
    try {
      const endpoint = editingPositionId ? `/api/principal/positions/${editingPositionId}` : "/api/principal/positions";
      await apiFetch(endpoint, {
        method: editingPositionId ? "PUT" : "POST",
        body: JSON.stringify(positionForm)
      });
      setMessage(editingPositionId ? "Position updated." : "Position created.");
      resetPositionForm();
      await loadData();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to save position");
    }
  }

  async function deletePosition(id: string) {
    if (!confirm("Delete this position?")) return;
    try {
      await apiFetch(`/api/principal/positions/${id}`, { method: "DELETE" });
      setMessage("Position deleted.");
      await loadData();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to delete position");
    }
  }

  async function savePositionOrder(updatedPositions: Position[]) {
    try {
      await apiFetch("/api/principal/positions/reorder", {
        method: "POST",
        body: JSON.stringify({ positionIds: updatedPositions.map((position) => position.id) })
      });
      await loadData();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to reorder positions");
    }
  }

  async function submitCandidate(event: FormEvent) {
    event.preventDefault();
    try {
      const formData = new FormData();
      formData.append("positionId", candidateForm.positionId);
      formData.append("name", candidateForm.name);
      formData.append("bio", candidateForm.bio);
      formData.append("order", String(candidateForm.order));
      if (candidatePhoto) {
        formData.append("photo", candidatePhoto);
      }

      const endpoint = editingCandidateId ? `/api/principal/candidates/${editingCandidateId}` : "/api/principal/candidates";
      const response = await fetch(endpoint, {
        method: editingCandidateId ? "PUT" : "POST",
        body: formData,
        credentials: "include"
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error ?? "Unable to save candidate");
      }
      setMessage(editingCandidateId ? "Candidate updated." : "Candidate created.");
      resetCandidateForm();
      await loadData();
      return payload;
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to save candidate");
      return null;
    }
  }

  async function deleteCandidate(id: string) {
    if (!confirm("Delete this candidate?")) return;
    try {
      await apiFetch(`/api/principal/candidates/${id}`, { method: "DELETE" });
      setMessage("Candidate deleted.");
      await loadData();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to delete candidate");
    }
  }

  async function createGrade() {
    try {
      await apiFetch("/api/principal/grades", {
        method: "POST",
        body: JSON.stringify(gradeForm)
      });
      setMessage("Grade created.");
      setShowGradeForm(false);
      await loadData();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to create grade");
    }
  }

  async function deleteGrade(id: string) {
    if (!confirm("Delete this grade and all its sections/students?")) return;
    try {
      await apiFetch(`/api/principal/grades/${id}`, { method: "DELETE" });
      setMessage("Grade deleted.");
      await loadData();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to delete grade");
    }
  }

  async function createSection() {
    if (!sectionGradeId) return;
    try {
      await apiFetch(`/api/principal/grades/${sectionGradeId}/sections`, {
        method: "POST",
        body: JSON.stringify(sectionForm)
      });
      setMessage("Section created.");
      setShowSectionForm(false);
      setSectionForm({ name: "", studentCount: 40 });
      await loadData();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to create section");
    }
  }

  async function updateSection() {
    if (!editingSection) return;
    try {
      await apiFetch(`/api/principal/sections/${editingSection.id}`, {
        method: "PUT",
        body: JSON.stringify(sectionForm)
      });
      setMessage("Section updated.");
      setEditingSection(null);
      setSectionForm({ name: "", studentCount: 40 });
      await loadData();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to update section");
    }
  }

  async function deleteSection(id: string) {
    if (!confirm("Delete this section and all its students?")) return;
    try {
      await apiFetch(`/api/principal/sections/${id}`, { method: "DELETE" });
      setMessage("Section deleted.");
      await loadData();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to delete section");
    }
  }

  if (loading || !dashboard || !election) {
    if (loadError) {
      return (
        <div className="grid min-h-[60vh] place-items-center">
          <Card className="max-w-lg text-center">
            <h2 className="text-2xl font-semibold text-navy">Dashboard unavailable</h2>
            <p className="mt-3 text-sm text-slate-600">{loadError}</p>
            <div className="mt-6 flex justify-center gap-3">
              <Button variant="ghost" onClick={() => navigate("/principal/login")}>
                Back to Login
              </Button>
              <Button onClick={() => loadData()}>Retry</Button>
            </div>
          </Card>
        </div>
      );
    }

    return (
      <div className="grid min-h-[60vh] place-items-center text-slate-500">
        Loading dashboard...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <TopBar
        title="Principal Dashboard"
        subtitle="Manage the election lifecycle, positions, candidates, and live participation without exposing vote counts while voting is active."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => navigate("/vote")}>
              Open Voting Station
            </Button>
            {election.status === "DRAFT" ? (
              <Button variant="primary" onClick={() => toggleElection("start")}>
                Start Election
              </Button>
            ) : null}
            {election.status === "LIVE" ? (
              <Button variant="danger" onClick={() => toggleElection("end")}>
                End Election
              </Button>
            ) : null}
            {election.status === "ENDED" ? (
              <Button variant="secondary" onClick={() => toggleElection("publish")}>
                Publish Results
              </Button>
            ) : null}
            {election.status === "PUBLISHED" ? (
              <Button variant="ghost" onClick={createNewDraft}>
                Create New Draft
              </Button>
            ) : null}
          </div>
        }
      />

      {message ? <div className="rounded-2xl bg-blue-50 px-4 py-3 text-sm text-blue-800">{message}</div> : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Participation"
          value={`${dashboard.totals.participationPercentage}%`}
          hint={`${dashboard.totals.votedStudents} of ${dashboard.totals.totalStudents} students verified and voted`}
        />
        <StatCard label="Positions" value={dashboard.totals.totalPositions} />
        <StatCard label="Candidates" value={dashboard.totals.totalCandidates} />
        <StatCard label="Election State" value={election.status} hint={election.resultsPublished ? "Published" : "Hidden"} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Card>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-navy">Election Settings</h2>
              <p className="mt-1 text-sm text-slate-500">Title and description displayed across the portals.</p>
            </div>
            <Badge tone={election.status === "LIVE" ? "success" : election.status === "PUBLISHED" ? "accent" : "default"}>
              {election.status}
            </Badge>
          </div>
          <div className="mt-5 grid gap-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Title</label>
              <Input
                disabled={!isDraft}
                value={electionForm.title}
                onChange={(e) => setElectionForm((prev) => ({ ...prev, title: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Description</label>
              <Textarea
                rows={3}
                disabled={!isDraft}
                value={electionForm.description}
                onChange={(e) => setElectionForm((prev) => ({ ...prev, description: e.target.value }))}
              />
            </div>
            <div className="flex justify-end">
              <Button onClick={submitElection} disabled={!isDraft}>
                Save Election
              </Button>
            </div>
          </div>
          {!isDraft ? (
            <div className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
              This election is locked because it is not in draft mode. Create a new draft election to change positions or candidates.
            </div>
          ) : null}
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-navy">Position Management</h2>
              <p className="mt-1 text-sm text-slate-500">Create, edit, delete, and reorder positions.</p>
            </div>
            <Button variant="ghost" onClick={resetPositionForm} disabled={!isDraft}>
              New Position
            </Button>
          </div>
          <form className="mt-5 grid gap-4" onSubmit={submitPosition}>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Name</label>
                <Input
                  disabled={!isDraft}
                  value={positionForm.name}
                  onChange={(e) => setPositionForm((prev) => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Order</label>
                <Input
                  type="number"
                  disabled={!isDraft}
                  value={positionForm.order}
                  onChange={(e) => setPositionForm((prev) => ({ ...prev, order: Number(e.target.value) }))}
                />
              </div>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Description</label>
              <Textarea
                rows={3}
                disabled={!isDraft}
                value={positionForm.description}
                onChange={(e) => setPositionForm((prev) => ({ ...prev, description: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-3">
              {editingPositionId ? (
                <Button variant="ghost" type="button" onClick={resetPositionForm} disabled={!isDraft}>
                  Cancel
                </Button>
              ) : null}
              <Button type="submit" disabled={!isDraft}>
                {editingPositionId ? "Update Position" : "Create Position"}
              </Button>
            </div>
          </form>

          <div className="mt-6 space-y-3">
            {positions.map((position, index) => (
              <div key={position.id} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-navy">
                      {position.order + 1}. {position.name}
                    </div>
                    <div className="mt-1 text-sm text-slate-500">{position.description || "No description"}</div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      disabled={!isDraft || index === 0}
                      type="button"
                      onClick={() =>
                        {
                          const reordered = [...positions];
                          const previous = reordered[index - 1];
                          reordered[index - 1] = reordered[index];
                          reordered[index] = previous;
                          return savePositionOrder(reordered);
                        }
                      }
                    >
                      Up
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={!isDraft || index === positions.length - 1}
                      type="button"
                      onClick={() =>
                        {
                          const reordered = [...positions];
                          const next = reordered[index + 1];
                          reordered[index + 1] = reordered[index];
                          reordered[index] = next;
                          return savePositionOrder(reordered);
                        }
                      }
                    >
                      Down
                    </Button>
                    <Button
                      variant="ghost"
                      type="button"
                      disabled={!isDraft}
                      onClick={() => {
                        setEditingPositionId(position.id);
                        setPositionForm({
                          name: position.name,
                          description: position.description ?? "",
                          order: position.order
                        });
                      }}
                    >
                      Edit
                    </Button>
                    <Button type="button" variant="danger" onClick={() => deletePosition(position.id)} disabled={!isDraft}>
                      Delete
                    </Button>
                  </div>
                </div>
                <div className="mt-3 text-xs text-slate-500">{position.candidates.length} candidates</div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-navy">Candidate Management</h2>
              <p className="mt-1 text-sm text-slate-500">Upload an optional candidate photo and assign the candidate to a position.</p>
            </div>
            <Button type="button" variant="ghost" onClick={resetCandidateForm} disabled={!isDraft}>
              New Candidate
            </Button>
          </div>

          <form className="mt-5 grid gap-4" onSubmit={submitCandidate}>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Position</label>
                <Select
                  disabled={!isDraft}
                  value={candidateForm.positionId}
                  onChange={(e) => setCandidateForm((prev) => ({ ...prev, positionId: e.target.value }))}
                >
                  {positions.map((position) => (
                    <option key={position.id} value={position.id}>
                      {position.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Order</label>
                <Input
                  type="number"
                  disabled={!isDraft}
                  value={candidateForm.order}
                  onChange={(e) => setCandidateForm((prev) => ({ ...prev, order: Number(e.target.value) }))}
                />
              </div>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Name</label>
              <Input
                disabled={!isDraft}
                value={candidateForm.name}
                onChange={(e) => setCandidateForm((prev) => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Bio</label>
              <Textarea
                rows={3}
                disabled={!isDraft}
                value={candidateForm.bio}
                onChange={(e) => setCandidateForm((prev) => ({ ...prev, bio: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Photo</label>
              <Input type="file" accept="image/*" disabled={!isDraft} onChange={(e) => setCandidatePhoto(e.target.files?.[0] ?? null)} />
            </div>
            <div className="flex justify-end gap-3">
              {editingCandidateId ? (
                <Button variant="ghost" type="button" onClick={resetCandidateForm} disabled={!isDraft}>
                  Cancel
                </Button>
              ) : null}
              <Button type="submit" disabled={!isDraft}>
                {editingCandidateId ? "Update Candidate" : "Create Candidate"}
              </Button>
            </div>
          </form>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-navy">Candidates by Position</h2>
              <p className="mt-1 text-sm text-slate-500">Review all candidates and manage updates quickly.</p>
            </div>
            <Select
              className="max-w-[220px]"
              disabled={!isDraft}
              value={selectedPositionId}
              onChange={(e) => setSelectedPositionId(e.target.value)}
            >
              {positions.map((position) => (
                <option key={position.id} value={position.id}>
                  {position.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="mt-5 space-y-3">
            {selectedPosition?.candidates.length ? (
              selectedPosition.candidates.map((candidate) => (
                <div key={candidate.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-start gap-4">
                    <div className="h-16 w-16 overflow-hidden rounded-2xl bg-slate-200">
                      {candidate.photoUrl ? (
                        <img src={candidate.photoUrl} alt={candidate.name} className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-navy">{candidate.name}</div>
                      <div className="mt-1 text-sm text-slate-500">{candidate.bio || "No bio provided"}</div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button
                        variant="ghost"
                        type="button"
                        disabled={!isDraft}
                        onClick={() => {
                          setEditingCandidateId(candidate.id);
                          setCandidateForm({
                            positionId: candidate.positionId,
                            name: candidate.name,
                            bio: candidate.bio ?? "",
                            order: candidate.order
                          });
                        }}
                      >
                        Edit
                      </Button>
                      <Button type="button" variant="danger" onClick={() => deleteCandidate(candidate.id)} disabled={!isDraft}>
                        Delete
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">
                No candidates for the selected position yet.
              </div>
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-navy">Class & Section Management</h2>
              <p className="mt-1 text-sm text-slate-500">Configure classes (6th-10th), sections, and student counts. Students are auto-generated.</p>
            </div>
            <Button variant="ghost" onClick={() => { setShowGradeForm(!showGradeForm); setShowSectionForm(false); }}>
              {showGradeForm ? "Cancel" : "Add Class"}
            </Button>
          </div>

          {showGradeForm ? (
            <div className="mt-5 flex items-end gap-4">
              <div className="flex-1">
                <label className="mb-2 block text-sm font-medium text-slate-700">Class</label>
                <Select value={String(gradeForm.name)} onChange={(e) => setGradeForm({ name: Number(e.target.value) })}>
                  {[6, 7, 8, 9, 10].map((g) => (
                    <option key={g} value={g}>Class {g}</option>
                  ))}
                </Select>
              </div>
              <Button onClick={createGrade}>Create</Button>
            </div>
          ) : null}

          <div className="mt-5 space-y-4">
            {grades.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">
                No classes configured yet. Add a class to get started.
              </div>
            ) : null}
            {grades.map((grade) => (
              <div key={grade.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-lg font-semibold text-navy">Class {grade.name}</div>
                  <div className="flex gap-2">
                    <Button variant="ghost" onClick={() => {
                      setSectionGradeId(grade.id);
                      setEditingSection(null);
                      setSectionForm({ name: "", studentCount: 40 });
                      setShowSectionForm(true);
                    }}>Add Section</Button>
                    <Button variant="danger" onClick={() => deleteGrade(grade.id)}>Delete</Button>
                  </div>
                </div>
                {showSectionForm && sectionGradeId === grade.id && !editingSection ? (
                  <div className="mt-4 flex items-end gap-4 rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex-1">
                      <label className="mb-2 block text-sm font-medium text-slate-700">Section Name</label>
                      <Input
                        placeholder="e.g. A"
                        value={sectionForm.name}
                        onChange={(e) => setSectionForm((prev) => ({ ...prev, name: e.target.value.toUpperCase() }))}
                      />
                    </div>
                    <div className="w-32">
                      <label className="mb-2 block text-sm font-medium text-slate-700">Students</label>
                      <Input
                        type="number"
                        min={1}
                        value={sectionForm.studentCount}
                        onChange={(e) => setSectionForm((prev) => ({ ...prev, studentCount: Math.max(1, Number(e.target.value)) }))}
                      />
                    </div>
                    <Button onClick={createSection}>Create</Button>
                  </div>
                ) : null}
                {editingSection && editingSection.gradeId === grade.id ? (
                  <div className="mt-4 flex items-end gap-4 rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="w-32">
                      <label className="mb-2 block text-sm font-medium text-slate-700">Students</label>
                      <Input
                        type="number"
                        min={1}
                        value={sectionForm.studentCount}
                        onChange={(e) => setSectionForm((prev) => ({ ...prev, studentCount: Math.max(1, Number(e.target.value)) }))}
                      />
                    </div>
                    <Button onClick={updateSection}>Update</Button>
                    <Button variant="ghost" onClick={() => { setEditingSection(null); setShowSectionForm(false); }}>Cancel</Button>
                  </div>
                ) : null}
                <div className="mt-3 space-y-2">
                  {grade.sections.length === 0 ? (
                    <div className="text-sm text-slate-500 italic">No sections added yet.</div>
                  ) : null}
                  {grade.sections.map((section) => (
                    <div key={section.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
                      <div>
                        <span className="font-medium text-navy">Section {section.name}</span>
                        <span className="ml-3 text-sm text-slate-500">{section.studentCount} students (Roll 1-{section.studentCount})</span>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="ghost" onClick={() => {
                          setEditingSection({ id: section.id, gradeId: grade.id });
                          setSectionForm({ name: section.name, studentCount: section.studentCount });
                          setShowSectionForm(false);
                        }}>Edit</Button>
                        <Button variant="danger" onClick={() => deleteSection(section.id)}>Delete</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-navy">Voter Summary</h2>
              <p className="mt-1 text-sm text-slate-500">Overview of voter status across all classes.</p>
            </div>
          </div>
          <div className="mt-5 space-y-3">
            {grades.map((grade) => {
              const total = grade.sections.reduce((sum, s) => sum + s.studentCount, 0);
              return (
                <div key={grade.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="font-semibold text-navy">Class {grade.name}</div>
                  <div className="mt-2 grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-slate-500">Sections:</span>
                      <span className="ml-2 font-medium">{grade.sections.length}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Total students:</span>
                      <span className="ml-2 font-medium">{total}</span>
                    </div>
                  </div>
                </div>
              );
            })}
            {grades.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">
                No classes configured.
              </div>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  );
}
