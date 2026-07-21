import { apiFetch } from "./api";

export type Ticket = {
  id: string;
  title: string;
  description: string;
  attachmentName?: string | null;
  status: "OPEN" | "RESOLVED";
  category: string;
  priority: string;
  aiCategory?: string | null;
  aiPriority?: string | null;
  aiDraftReply?: string | null;
  aiCitations?: string[];
  finalReply?: string | null;
  createdAt: string;
  resolvedAt?: string | null;
  submittedBy?: { id: string; email: string };
  overrideLogs?: {
    id: string;
    field: string;
    fromValue: string;
    toValue: string;
    changedBy: string;
    changedAt: string;
  }[];
};

export function createTicket(
  title: string,
  description: string,
  attachmentName?: string,
) {
  return apiFetch("/tickets", {
    method: "POST",
    body: JSON.stringify({ title, description, attachmentName }),
  }) as Promise<Ticket>;
}

export function getMyTickets() {
  return apiFetch("/tickets/my") as Promise<Ticket[]>;
}

export function getAllTickets(filters: {
  status?: string;
  category?: string;
  priority?: string;
  search?: string;
}) {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.category) params.set("category", filters.category);
  if (filters.priority) params.set("priority", filters.priority);
  if (filters.search) params.set("search", filters.search);

  return apiFetch(`/tickets?${params.toString()}`) as Promise<Ticket[]>;
}

export function getTicket(id: string) {
  return apiFetch(`/tickets/${id}`) as Promise<Ticket>;
}

export function getDraftReply(id: string, force = false) {
  return apiFetch(
    `/tickets/${id}/draft-reply${force ? "?force=true" : ""}`,
  ) as Promise<{
    draft: string;
    citations: string[];
  }>;
}

export function overrideCategory(id: string, category: string) {
  return apiFetch(`/tickets/${id}/category`, {
    method: "PATCH",
    body: JSON.stringify({ category }),
  }) as Promise<Ticket>;
}

export function overridePriority(id: string, priority: string) {
  return apiFetch(`/tickets/${id}/priority`, {
    method: "PATCH",
    body: JSON.stringify({ priority }),
  }) as Promise<Ticket>;
}

export function sendReply(id: string, reply: string) {
  return apiFetch(`/tickets/${id}/reply`, {
    method: "PATCH",
    body: JSON.stringify({ reply }),
  }) as Promise<Ticket>;
}
