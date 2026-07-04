"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className="bg-indigo-700 text-white px-6 py-3 flex items-center justify-between shadow">
      <div className="flex items-center gap-6">
        <Link href="/dashboard" className="font-bold text-lg tracking-tight">
          TaskAI
        </Link>
        <Link href="/dashboard" className="text-sm hover:underline">
          Dashboard
        </Link>
        <Link href="/assistant" className="text-sm hover:underline">
          AI Assistant
        </Link>
      </div>
      <div className="flex items-center gap-4 text-sm">
        {user && (
          <>
            <span className="opacity-80">
              {user.name} ({user.plan_type})
            </span>
            <button onClick={logout} className="bg-indigo-900 px-3 py-1 rounded hover:bg-indigo-800">
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
