import { Ticket } from "@/lib/tickets";

const statusStyles: Record<Ticket["status"], string> = {
  OPEN: "bg-amber-100 text-amber-800",
  RESOLVED: "bg-emerald-100 text-emerald-700",
};

export function MyTicketsList({ tickets }: { tickets: Ticket[] }) {
  if (tickets.length === 0) {
    return <p className="mt-6 text-sm text-stone-400">No tickets yet.</p>;
  }

  return (
    <div className="mt-6 space-y-3">
      {tickets.map((ticket) => (
        <div key={ticket.id} className="rounded-xl bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-medium text-stone-800">{ticket.title}</p>
              <p className="mt-1 text-sm text-stone-500 line-clamp-2">
                {ticket.description}
              </p>
              <div className="mt-2 flex gap-2 text-xs text-stone-400">
                <span>{ticket.category}</span>
                <span>·</span>
                <span>{ticket.priority} priority</span>
              </div>
            </div>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${statusStyles[ticket.status]}`}
            >
              {ticket.status}
            </span>
          </div>
          {ticket.finalReply && (
            <div className="mt-3 rounded-lg bg-stone-50 p-3 text-sm text-stone-600">
              <span className="font-medium text-stone-500">Reply: </span>
              {ticket.finalReply}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
