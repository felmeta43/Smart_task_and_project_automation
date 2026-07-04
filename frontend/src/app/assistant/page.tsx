"use client";

import { useState, useEffect, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/lib/auth-context";
import { api, Project, ProjectPlan, CodeReview, GeneratedTask } from "@/lib/api";

type Tab = "tasks" | "plan" | "review";

export default function AssistantPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [user, loading, router]);

  const [tab, setTab] = useState<Tab>("tasks");
  const [prompt, setPrompt] = useState("");
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("python");
  const [selectedProjectId, setSelectedProjectId] = useState<number | "">("");
  const [result, setResult] = useState<GeneratedTask[] | ProjectPlan | CodeReview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const { data: projects } = useQuery<Project[]>({
    queryKey: ["projects"],
    queryFn: () => api.get<Project[]>("/projects/").then((r) => r.data),
    enabled: !!user,
  });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    setBusy(true);
    try {
      if (tab === "tasks") {
        if (!selectedProjectId) throw new Error("Select a project first.");
        const res = await api.post("/ai/generate-tasks", {
          project_id: selectedProjectId,
          prompt,
        });
        setResult(res.data.tasks);
      } else if (tab === "plan") {
        const res = await api.post("/ai/project-plan", { prompt });
        setResult(res.data);
      } else {
        const res = await api.post("/ai/code-review", { code, language });
        setResult(res.data);
      }
    } catch (err: unknown) {
      setError(
        (err as { message?: string })?.message || "Something went wrong. Try again."
      );
    } finally {
      setBusy(false);
    }
  }

  if (loading || !user) return null;

  const TAB_BTN =
    "px-4 py-2 rounded-t-lg text-sm font-medium border-b-2 transition-colors";
  const ACTIVE = "border-indigo-600 text-indigo-700 bg-white";
  const INACTIVE = "border-transparent text-gray-500 hover:text-gray-700";

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-1">AI Assistant</h1>
        <p className="text-gray-500 text-sm mb-6">Generate tasks, project plans, or get code reviews — powered by AI.</p>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-gray-200 mb-6">
          {(["tasks", "plan", "review"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => { setTab(t); setResult(null); setError(""); }}
              className={`${TAB_BTN} ${tab === t ? ACTIVE : INACTIVE}`}
            >
              {t === "tasks" ? "Task Generator" : t === "plan" ? "Project Planner" : "Code Review"}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === "tasks" && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1">Project</label>
                  <select
                    required
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(Number(e.target.value))}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  >
                    <option value="">— Select a project —</option>
                    {projects?.map((p) => (
                      <option key={p.id} value={p.id}>{p.title}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Describe the project or feature</label>
                  <textarea
                    required
                    rows={3}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder='e.g. "Build an ecommerce system with product listings and checkout"'
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
              </>
            )}

            {tab === "plan" && (
              <div>
                <label className="block text-sm font-medium mb-1">Describe your project idea</label>
                <textarea
                  required
                  rows={4}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder='e.g. "Hospital management system with AI triage, patient records, and billing"'
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>
            )}

            {tab === "review" && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1">Language</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  >
                    {["python", "typescript", "javascript", "go", "rust", "java"].map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Paste your code</label>
                  <textarea
                    required
                    rows={10}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="// paste code here…"
                    className="w-full border rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
              </>
            )}

            {error && <p className="text-red-600 text-sm">{error}</p>}

            <button
              type="submit"
              disabled={busy}
              className="bg-indigo-700 text-white px-5 py-2 rounded-lg font-semibold hover:bg-indigo-800 disabled:opacity-60"
            >
              {busy ? "Thinking…" : tab === "tasks" ? "Generate Tasks" : tab === "plan" ? "Generate Plan" : "Review Code"}
            </button>
          </form>

          {/* Results */}
          {result && (
            <div className="mt-6 border-t pt-5">
              {tab === "tasks" && (
                <div>
                  <h3 className="font-semibold mb-3">Generated Tasks</h3>
                  <ul className="space-y-3">
                    {(result as GeneratedTask[]).map((t, i) => (
                      <li key={i} className="border rounded-lg p-3 flex items-start gap-3">
                        <span className="text-xs font-bold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full mt-0.5">
                          {t.priority}
                        </span>
                        <div>
                          <p className="font-medium text-sm">{t.title}</p>
                          {t.description && <p className="text-xs text-gray-500 mt-0.5">{t.description}</p>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {tab === "plan" && (
                <div className="space-y-5">
                  <div>
                    <h3 className="font-semibold mb-2">Modules</h3>
                    <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                      {(result as ProjectPlan).modules.map((m, i) => <li key={i}>{m}</li>)}
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Milestones</h3>
                    <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                      {(result as ProjectPlan).milestones.map((m, i) => <li key={i}>{m}</li>)}
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">Timeline</h3>
                    <p className="text-sm text-gray-700">{(result as ProjectPlan).timeline}</p>
                  </div>
                </div>
              )}

              {tab === "review" && (
                <div className="space-y-5">
                  <div>
                    <h3 className="font-semibold mb-2 text-red-700">Issues Found</h3>
                    <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                      {(result as CodeReview).issues.map((m, i) => <li key={i}>{m}</li>)}
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2 text-indigo-700">Suggestions</h3>
                    <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                      {(result as CodeReview).suggestions.map((m, i) => <li key={i}>{m}</li>)}
                    </ul>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h3 className="font-semibold mb-1 text-sm">Summary</h3>
                    <p className="text-sm text-gray-700">{(result as CodeReview).summary}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
