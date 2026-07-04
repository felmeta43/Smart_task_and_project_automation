"use client";

import { useState, FormEvent, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/lib/auth-context";
import { api, Project, Task } from "@/lib/api";

const STATUSES: Task["status"][] = ["todo", "doing", "done"];
const STATUS_LABELS: Record<Task["status"], string> = {
  todo: "To Do",
  doing: "In Progress",
  done: "Done",
};
const PRIORITY_COLORS: Record<Task["priority"], string> = {
  high: "bg-red-100 text-red-700",
  medium: "bg-yellow-100 text-yellow-700",
  low: "bg-green-100 text-green-700",
};

export default function ProjectPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const projectId = Number(params.id);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [user, loading, router]);

  const queryClient = useQueryClient();

  const { data: project } = useQuery<Project>({
    queryKey: ["project", projectId],
    queryFn: () => api.get<Project>(`/projects/${projectId}`).then((r) => r.data),
    enabled: !!projectId,
  });

  const { data: tasks, isLoading: tasksLoading } = useQuery<Task[]>({
    queryKey: ["tasks", projectId],
    queryFn: () => api.get<Task[]>(`/tasks/${projectId}`).then((r) => r.data),
    enabled: !!projectId,
  });

  const [taskTitle, setTaskTitle] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMsg, setAiMsg] = useState("");

  const createTask = useMutation({
    mutationFn: (data: { title: string }) =>
      api.post(`/tasks/project/${projectId}`, { title: data.title }).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
      setTaskTitle("");
    },
  });

  const updateTask = useMutation({
    mutationFn: ({ id, ...data }: Partial<Task> & { id: number }) =>
      api
        .put(`/tasks/${id}`, data, { params: { project_id: projectId } })
        .then((r) => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["tasks", projectId] }),
  });

  const deleteTask = useMutation({
    mutationFn: (id: number) =>
      api.delete(`/tasks/${id}`, { params: { project_id: projectId } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["tasks", projectId] }),
  });

  async function handleGenerateTasks(e: FormEvent) {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiMsg("");
    try {
      const res = await api.post("/ai/generate-tasks", {
        project_id: projectId,
        prompt: aiPrompt,
      });
      const count = res.data.tasks.length;
      setAiMsg(`Generated and added ${count} tasks.`);
      setAiPrompt("");
      queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
    } catch {
      setAiMsg("Failed to generate tasks. Try again.");
    } finally {
      setAiLoading(false);
    }
  }

  if (loading || !user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <button onClick={() => router.push("/dashboard")} className="text-indigo-600 text-sm hover:underline mb-4 inline-block">
          ← Back to Dashboard
        </button>

        <h1 className="text-2xl font-bold mb-1">{project?.title ?? "Loading…"}</h1>
        <p className="text-gray-500 text-sm mb-6">{project?.description}</p>

        {/* AI Task Generator */}
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-5 mb-8">
          <h2 className="font-semibold text-indigo-800 mb-3">AI Task Generator</h2>
          <form onSubmit={handleGenerateTasks} className="flex gap-3 flex-wrap">
            <input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder='Describe your project (e.g. "Build a hospital management system")'
              className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 min-w-0"
            />
            <button
              type="submit"
              disabled={aiLoading}
              className="bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-800 disabled:opacity-60 whitespace-nowrap"
            >
              {aiLoading ? "Generating…" : "Generate Tasks"}
            </button>
          </form>
          {aiMsg && <p className="text-sm mt-2 text-indigo-700">{aiMsg}</p>}
        </div>

        {/* Manual task add */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (taskTitle.trim()) createTask.mutate({ title: taskTitle });
          }}
          className="flex gap-3 mb-6"
        >
          <input
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="Add a task manually…"
            className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <button
            type="submit"
            className="bg-gray-800 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-gray-900"
          >
            Add
          </button>
        </form>

        {/* Kanban board */}
        {tasksLoading ? (
          <p className="text-gray-400">Loading tasks…</p>
        ) : (
          <div className="grid md:grid-cols-3 gap-4">
            {STATUSES.map((status) => {
              const col = tasks?.filter((t) => t.status === status) ?? [];
              return (
                <div key={status} className="bg-white rounded-xl shadow p-4">
                  <h3 className="font-semibold mb-3 text-gray-700 flex items-center justify-between">
                    {STATUS_LABELS[status]}
                    <span className="bg-gray-100 text-gray-500 text-xs px-2 py-0.5 rounded-full">
                      {col.length}
                    </span>
                  </h3>
                  <div className="space-y-3">
                    {col.map((task) => (
                      <div key={task.id} className="border rounded-lg p-3 space-y-2">
                        <p className="text-sm font-medium">{task.title}</p>
                        {task.description && (
                          <p className="text-xs text-gray-500 line-clamp-2">{task.description}</p>
                        )}
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PRIORITY_COLORS[task.priority]}`}>
                            {task.priority}
                          </span>
                          <select
                            value={task.status}
                            onChange={(e) =>
                              updateTask.mutate({ id: task.id, status: e.target.value as Task["status"] })
                            }
                            className="text-xs border rounded px-1 py-0.5 ml-auto"
                          >
                            {STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {STATUS_LABELS[s]}
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={() => deleteTask.mutate(task.id)}
                            className="text-xs text-red-400 hover:text-red-600"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                    {col.length === 0 && (
                      <p className="text-xs text-gray-300 text-center py-4">Empty</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
