import axios from "axios";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000",
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export interface Project {
  id: number;
  title: string;
  description: string;
  created_at: string;
}

export interface Task {
  id: number;
  project_id: number;
  title: string;
  description: string;
  status: "todo" | "doing" | "done";
  priority: "low" | "medium" | "high";
  created_at: string;
}

export interface GeneratedTask {
  title: string;
  description: string;
  priority: string;
}

export interface ProjectPlan {
  modules: string[];
  milestones: string[];
  timeline: string;
}

export interface CodeReview {
  issues: string[];
  suggestions: string[];
  summary: string;
}
