/**
 * TicketGrid renders a responsive card grid of JIRA tickets.
 *
 * This is a Server Component that receives pre-fetched ticket data from the
 * dashboard page. It maps each ticket to a JiraTicketCard and handles the
 * empty state when no tickets match the current filters.
 */

import type { JiraTicket } from "@/types/jira.types";
import JiraTicketCard from "@/components/features/dashboard/JiraTicketCard";
import EmptyState from "@/components/ui/EmptyState";

interface TicketGridProps {
  tickets: JiraTicket[];
}

export default function TicketGrid({ tickets }: TicketGridProps) {
  if (tickets.length === 0) {
    return (
      <EmptyState
        title="No tickets found"
        description="Try adjusting your filters or check back when new JIRA issues are available."
      />
    );
  }

  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
      gap: 1,
      background: "var(--cds-border-subtle)",
    }}>
      {tickets.map((ticket) => (
        <JiraTicketCard key={ticket.id} ticket={ticket} />
      ))}
    </div>
  );
}
