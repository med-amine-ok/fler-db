import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Users, ChevronRight } from 'lucide-react';
import { PageState } from '../components/ui/States';
import { useLoad } from '../hooks/useLoad';
import { useAccess } from '../lib/access';
import { loadPeople } from '../lib/data';

const TEAMS = [
  { id: 'logistics', name: 'Logistics', description: 'Handling venues, transport, accommodation, and equipment allocation.' },
  { id: 'sponsoring', name: 'Sponsoring', description: 'Pitching, contract signing, and relationship management with corporate partners.' },
];

export const Teams = () => {
  const { season, canWrite } = useAccess();
  const load = useCallback(() => loadPeople(season.id), [season.id]);
  const { data: people, error, reload } = useLoad(load);

  if (!people) return <PageState error={error} reload={reload} />;

  return (
    <div className="space-y-6 md:space-y-8 px-1 md:px-0 w-full">
      <header className="space-y-2 md:space-y-3">
        <h1 className="text-2xl md:text-4xl font-bold text-text">Teams</h1>
        <p className="text-sm md:text-base text-gray-500">Select a team to view details or file reports.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {TEAMS.map((team) => (
          <Link
            key={team.id}
            to={`/teams/${team.id}`}
            className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 p-5 md:p-6 rounded-2xl cursor-pointer group bg-white hover:bg-gradient-to-br hover:from-white hover:to-gray-50/50 hover:-translate-y-1"
          >
            <div className="flex justify-between items-start mb-4 md:mb-6">
              <div className="p-2 md:p-3 bg-gradient-to-br from-primary/10 to-primary/5 rounded-lg text-primary group-hover:shadow-lg transition-all">
                <Users size={20} className="md:w-6 md:h-6" />
              </div>
              <span className="bg-gray-100 text-gray-600 px-2 md:px-3 py-1 rounded-lg text-xs md:text-sm font-medium whitespace-nowrap">
                {people.filter((p) => !p.disabled && (p.team === team.id || p.team === 'both')).length} Members
              </span>
            </div>

            <h3 className="text-lg md:text-xl font-bold mb-2 group-hover:text-primary transition-colors line-clamp-2">{team.name}</h3>
            <p className="text-xs md:text-sm text-gray-500 mb-6 md:mb-8 line-clamp-2 md:line-clamp-3 min-h-[2.5rem]">{team.description}</p>

            <div className="flex items-center text-primary font-medium text-xs md:text-sm gap-1 group-hover:gap-2 transition-all">
              View Dashboard <ChevronRight size={16} className="md:w-5 md:h-5" />
            </div>
          </Link>
        ))}
      </div>

      {canWrite && (
        <Link to="/teams/sponsoring/report" className="inline-flex items-center gap-2 min-h-11 text-primary font-semibold text-sm hover:underline">
          <ClipboardList size={18} /> Write a contact report
        </Link>
      )}
    </div>
  );
};
