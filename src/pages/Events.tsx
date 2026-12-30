import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar as CalendarIcon, ArrowRight, Edit2, Plus } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { PageState } from '../components/ui/States';
import { EventFormModal } from '../components/EventFormModal';
import { useLoad } from '../hooks/useLoad';
import { useAccess } from '../lib/access';
import { formatDate, loadEvents, type EventRow } from '../lib/data';
import { eventLook } from '../lib/events';

export const Events = () => {
  const { season, isAdmin, canWrite } = useAccess();
  const load = useCallback(() => loadEvents(season.id), [season.id]);
  const { data: events, error, reload } = useLoad(load);
  const [editing, setEditing] = useState<EventRow | 'new' | null>(null);

  if (!events) return <PageState error={error} reload={reload} />;

  return (
    <div className="space-y-6 md:space-y-8 w-full max-w-7xl mx-auto px-1 md:px-0 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 md:gap-6">
        <div className="space-y-1 md:space-y-2 w-full sm:flex-1">
          <h1 className="text-2xl md:text-4xl font-extrabold text-text tracking-tight">Event Workspaces</h1>
          <p className="text-sm text-gray-500">Select an event to open its sponsorship contracts, logistics and documents.</p>
        </div>
        {isAdmin && canWrite && (
          <Button onClick={() => setEditing('new')} className="shrink-0">
            <Plus size={16} className="mr-1" /> Add Event
          </Button>
        )}
      </div>

      {events.length === 0 && (
        <div className="py-16 text-center text-gray-500">
          <CalendarIcon size={40} className="mx-auto mb-3 opacity-40" />
          <p>No events in {season.name} yet.{!isAdmin && ' An admin can add them.'}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {events.map((event) => {
          const { gradient, logo } = eventLook(event.name);
          return (
            <Card key={event.id} hover className="relative flex flex-col h-full overflow-hidden group border-0 shadow-lg hover:shadow-xl transition-all duration-300 rounded-3xl bg-white">
              <div className={`h-36 w-full bg-gradient-to-br ${gradient} relative overflow-hidden flex items-center justify-center border-b border-gray-100`}>
                {logo ? (
                  <img src={logo} alt="" className="w-[40%] h-full object-contain px-2" />
                ) : (
                  <CalendarIcon size={32} className="text-white/80" />
                )}
                <Badge className="absolute top-4 left-4 bg-black/60 text-white">{event.status ?? 'planned'}</Badge>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-1">
                  <h2 className="text-lg md:text-xl font-bold text-text group-hover:text-primary transition-colors line-clamp-1">
                    {/* The link covers the whole card */}
                    <Link to={`/events/${event.id}/dossier`} className="after:absolute after:inset-0 after:rounded-3xl">
                      {event.name}
                    </Link>
                  </h2>
                  <p className="text-sm text-gray-500">{event.event_date ? formatDate(event.event_date) : 'Date not set'}</p>
                </div>
                <div className="flex items-center justify-between min-h-11">
                  <span className="text-primary text-xs font-bold flex items-center">
                    Enter Workspace <ArrowRight size={12} className="ml-1" />
                  </span>
                  {isAdmin && canWrite && (
                    <button
                      onClick={() => setEditing(event)}
                      aria-label={`Edit ${event.name}`}
                      className="relative z-10 w-11 h-11 flex items-center justify-center text-gray-500 hover:text-primary hover:bg-primary/5 rounded-xl"
                    >
                      <Edit2 size={16} />
                    </button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {editing && (
        <EventFormModal
          item={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />
      )}
    </div>
  );
};
