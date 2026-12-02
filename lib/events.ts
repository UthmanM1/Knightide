// Replace this static list with a query against the `events` table when events are live.
// Keeping the shape here means the list and detail pages don't need to change when that happens.

export type EventItem = {
  slug: string;
  tags: string[];
  title: string;
  date: string;
  body: string;
  venue: string;
  formats: string[];
  ticketTypes: { name: string; price: string }[];
  replayWindow: string;
  featured?: boolean;
};

// No events are scheduled yet. Add real events here (or move to the `events` table) when they're confirmed:
// the Events page shows a "coming soon" sign-up while this list is empty.
export const events: EventItem[] = [];

export function getEventBySlug(slug: string) {
  return events.find((e) => e.slug === slug);
}
