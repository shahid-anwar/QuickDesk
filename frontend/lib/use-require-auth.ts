"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./auth-context";

export function useRequireAuth(allowedRole?: "EMPLOYEE" | "AGENT") {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push("/login");
      return;
    }
    if (allowedRole && user.role !== allowedRole) {
      // logged in, but wrong role for this page — send them to their own home
      router.push(user.role === "AGENT" ? "/agent" : "/");
    }
  }, [user, loading, allowedRole, router]);

  return { user, loading };
}
