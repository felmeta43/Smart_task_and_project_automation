"use client";

import { useState, FormEvent, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/lib/auth-context";
import { api, Project } from "@/lib/api";

function useProjects() {
  return useQuery<Project[]>({
    queryKey: ["projects"],
    queryFn: () => api.get<Project[]>("/projects/").then((r) => r.data),
  });
}

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [user, loading, router]);

  const queryClient = useQueryClient();
  const { data: projects, isLoading } = useProjects();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [showForm, setShowForm] = useState(false);

  const createProject = useMutation({
    mutationFn: (data: { title: string; description: string }) =>
      api.post<Project>("/projects/", data).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      setTitle("");
      setDescription("");
      setShowForm(false);
    },
  });

  const deleteProject = useMutation({
    mutationFn: (id: number) => api.delete(`/projects/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects"] }),
  });

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    createProject.mutate({ title, description });
  }

  if (loading || !user) return null;

  const done = projects?.filter((p) => false).length ?? 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold">Welcome back, {user.name}</h1>
            <p className="text-gray-500 text-sm mt-1">
              {projects?.length ?? 0} active project{projects?.length !== 1 ? "s" : ""}
            </p>
          </div>
          <button
            onClick={() => setShowForm((v) => !v)}
            className="bg-indigo-700 text-white px-4 py-2 rounded-lg font-semibold hover:bg-indigo-800"
          >
            {showForm ? "Cancel" : "+ New Project"}
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-xl shadow p-6 mb-6 space-y-4"
          >
            <h2 className="font-semibold text-lg">New Project</h2>
            <input
              required
              placeholder="Project title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <textarea
              placeholder="Short description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <button
              type="submit"
              disabled={createProject.isPending}
              className="bg-indigo-700 text-white px-5 py-2 rounded-lg font-semibold hover:bg-indigo-800 disabled:opacity-60"
            >
              {createProject.isPending ? "Creating…" : "Create Project"}
            </button>
          </form>
        )}

        {isLoading ? (
          <p className="text-gray-400">Loading projects…</p>
        ) : projects?.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <p className="text-4xl mb-3">📁</p>
            <p>No projects yet. Create your first one!</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects?.map((project) => (
              <div
                key={project.id}
                className="bg-white rounded-xl shadow p-5 flex flex-col gap-3 hover:shadow-md transition"
              >
                <div>
                  <h3 className="font-semibold text-lg truncate">{project.title}</h3>
                  <p className="text-gray-500 text-sm line-clamp-2 mt-1">
                    {project.description || "No description"}
                  </p>
                </div>
                <p className="text-xs text-gray-400">
                  Created {new Date(project.created_at).toLocaleDateString()}
                </p>
                <div className="flex gap-2 mt-auto">
                  <button
                    onClick={() => router.push(`/projects/${project.id}`)}
                    className="flex-1 bg-indigo-50 text-indigo-700 py-1.5 rounded-lg text-sm font-medium hover:bg-indigo-100"
                  >
                    Open
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Delete this project?")) deleteProject.mutate(project.id);
                    }}
                    className="px-3 bg-red-50 text-red-600 rounded-lg text-sm hover:bg-red-100"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
