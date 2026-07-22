"use client";

import { useEffect, useState, useCallback } from "react";
import { useRequireAuth } from "@/lib/use-require-auth";
import { getMyTickets, Ticket } from "@/lib/tickets";
import { TicketForm } from "@/components/TicketForm";
import { MyTicketsList } from "@/components/MyTicketsList";
import { useAuth } from "@/lib/auth-context";
import { useTicketEvents } from "@/lib/use-events";

export default function HomePage() {
  const { user, loading } = useRequireAuth("EMPLOYEE");
  const { logout } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(true);

  const loadTickets = useCallback(async () => {
    setLoadingTickets(true);
    try {
      const data = await getMyTickets();
      setTickets(data);
    } finally {
      setLoadingTickets(false);
    }
  }, []);

  useEffect(() => {
    if (user) loadTickets();
  }, [user, loadTickets]);

  useTicketEvents({
    onResolved: (resolvedTicket: any) => {
      setTickets((prev) =>
        prev.map((t) => (t.id === resolvedTicket.id ? resolvedTicket : t)),
      );
    },
  });

  if (loading || !user) return null; // useRequireAuth handles the redirect

  return (
    <div className="min-h-screen bg-stone-50 p-6">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-stone-800">
              My Tickets
            </h1>
            <p className="text-sm text-stone-400">{user.email}</p>
          </div>
          <button
            onClick={logout}
            className="text-white hover:text-stone-300 cursor-pointer mt-4 rounded-lg bg-amber-800 px-5 py-2 text-sm font-medium disabled:opacity-50 "
          >
            Sign out
          </button>
        </div>

        <div className="mt-6">
          <TicketForm onCreated={loadTickets} />
        </div>

        {loadingTickets ? (
          <p className="mt-6 text-sm text-stone-400">Loading tickets...</p>
        ) : (
          <MyTicketsList tickets={tickets} />
        )}
      </div>
    </div>
  );
}
