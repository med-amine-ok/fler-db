import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ArrowLeft } from 'lucide-react';
import { clsx } from 'clsx';
import { PageState } from '../../components/ui/States';
import { useLoad } from '../../hooks/useLoad';
import { useAccess } from '../../lib/access';
import { loadEvents } from '../../lib/data';
import { eventLook } from '../../lib/events';

export const SponsoringEvents = () => {
  const { season } = useAccess();
  const load = useCallback(() => loadEvents(season.id), [season.id]);
  const { data: events, error, reload } = useLoad(load);

  if (!events) return <PageState error={error} reload={reload} />;

  return (
    <div className="space-y-6 px-1 md:px-0 w-full">
      <div className="flex items-start md:items-center gap-3 md:gap-4">
        <Link to="/teams" aria-label="Back to Teams" className="w-11 h-11 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors shrink-0">
          <ArrowLeft size={20} />
        </Link>
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold text-text">Select Event</h1>
          <p className="text-xs md:text-sm text-gray-500">Choose an event to manage its sponsoring database.</p>
        </div>
      </div>

      {events.length === 0 && <p className="text-gray-500 py-10 text-center">No events in {season.name} yet.</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {events.map((event) => {
          const { logo } = eventLook(event.name);
          return (
            <Link
              key={event.id}
              to={`/teams/sponsoring/${event.id}`}
              className="shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 p-5 md:p-6 rounded-2xl group bg-white"
            >
              <div className="flex justify-between items-start mb-4 md:mb-6">
                <span
                  className={clsx(
                    'px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wide',
                    event.status === 'planned' ? 'bg-blue-50 text-blue-700' : event.status === 'ongoing' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'
                  )}
                >
                  {event.status ?? 'planned'}
                </span>
                <Calendar size={18} className="text-gray-500 group-hover:text-primary transition-colors shrink-0" />
              </div>
              <div className="flex items-center justify-between gap-2 min-h-20">
                <h2 className="text-lg md:text-xl font-bold line-clamp-2 min-w-0 break-words group-hover:text-primary transition-colors">{event.name}</h2>
                {logo && <img src={logo} alt="" className="w-20 h-20 object-contain shrink-0" />}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
