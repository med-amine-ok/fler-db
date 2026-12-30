import React, { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Calendar, Database, Users, User, CornerDownLeft, Sparkles, Building2, Box, LayoutDashboard } from 'lucide-react';
import { clsx } from 'clsx';
import { advancedMatch } from '../utils/search';
import { useAccess } from '../lib/access';
import { loadEvents } from '../lib/data';
import { useDialog } from '../hooks/useDialog';
import { useLoad } from '../hooks/useLoad';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

interface CommandItem {
  id: string;
  title: string;
  description: string;
  category: 'Pages' | 'Events' | 'Actions';
  icon: React.ElementType;
  action: () => void;
}

export const CommandPalette = ({ isOpen, onClose }: CommandPaletteProps) =>
  isOpen ? <Palette onClose={onClose} /> : null;

const Palette = ({ onClose }: { onClose: () => void }) => {
  const navigate = useNavigate();
  const { season, canWrite } = useAccess();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const ref = useDialog(true, onClose);
  const load = useCallback(() => loadEvents(season.id), [season.id]);
  const { data: events = [] } = useLoad(load);

  const items: CommandItem[] = [
    // Pages
    { id: 'home', title: 'Go to Overview', description: 'View the executive dashboard', category: 'Pages', icon: LayoutDashboard, action: () => { navigate('/home'); onClose(); } },
    { id: 'database', title: 'Go to Database', description: 'Manage raw data and profiles', category: 'Pages', icon: Database, action: () => { navigate('/database'); onClose(); } },
    { id: 'events', title: 'Go to Events', description: 'Browse all events and dossiers', category: 'Pages', icon: Calendar, action: () => { navigate('/events'); onClose(); } },
    { id: 'teams', title: 'Go to Teams', description: 'Manage Logistics and Sponsoring teams', category: 'Pages', icon: Users, action: () => { navigate('/teams'); onClose(); } },
    { id: 'profile', title: 'Go to My Profile', description: 'View your profile and progress', category: 'Pages', icon: User, action: () => { navigate('/profile'); onClose(); } },
    
    // Quick Actions
    ...(canWrite ? [
      { id: 'add-sponsorship', title: 'Add Company', description: 'Register a new sponsorship lead', category: 'Actions' as const, icon: Building2, action: () => { navigate('/teams/sponsoring/global/add'); onClose(); } },
      { id: 'add-logistics', title: 'Add Logistics Resource', description: 'Add a hotel, venue, food, goodies or passage', category: 'Actions' as const, icon: Box, action: () => { navigate('/teams/logistics/add'); onClose(); } },
    ] : []),

    // Events of the current season
    ...events.map((e) => ({
      id: `evt-${e.id}`, title: `Open ${e.name}`, description: `${season.name} event`, category: 'Events' as const, icon: Sparkles,
      action: () => { navigate(`/events/${e.id}/dossier`); onClose(); },
    })),
  ];

  const filteredItems = items.filter(item =>
    advancedMatch({
      title: item.title,
      description: item.description,
      category: item.category,
    }, query)
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % Math.max(1, filteredItems.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + filteredItems.length) % Math.max(1, filteredItems.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        filteredItems[selectedIndex].action();
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] px-4">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-gray-950/40 backdrop-blur-[4px] transition-opacity" onClick={onClose} />

      {/* Panel */}
      <div 
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        tabIndex={-1}
        className="relative bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-200/50 w-full max-w-lg overflow-hidden flex flex-col max-h-[50vh] transition-all duration-300 transform scale-100"
      >
        {/* Search Input */}
        <div className="flex items-center px-4 border-b border-gray-100 py-3.5">
          <Search className="text-gray-400 mr-3" size={20} />
          <input
            autoFocus
            aria-label="Search pages, actions and events"
            type="text"
            placeholder="Type a command or search..."
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }}
            onKeyDown={handleKeyDown}
            className="w-full min-h-11 bg-transparent border-0 text-text placeholder-gray-400 focus:outline-none focus:ring-0 text-base"
          />
          <div className="flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded text-[11px] font-bold text-gray-500">
            <span>ESC</span>
          </div>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto py-2">
          {filteredItems.length > 0 ? (
            <div className="space-y-1 px-2">
              {filteredItems.map((item, idx) => {
                const Icon = item.icon;
                const isSelected = idx === selectedIndex;
                return (
                  <button
                    key={item.id}
                    onClick={item.action}
                    className={clsx(
                      "w-full text-left flex items-center justify-between px-3 py-2.5 rounded-xl transition-all duration-150 group",
                      isSelected 
                        ? "bg-primary text-white shadow-md shadow-primary/20" 
                        : "hover:bg-gray-50 text-gray-700"
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={clsx(
                        "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors",
                        isSelected ? "bg-white/20 text-white" : "bg-gray-100 text-gray-500 group-hover:bg-primary/10 group-hover:text-primary"
                      )}>
                        <Icon size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className={clsx("text-sm font-semibold truncate", isSelected ? "text-white" : "text-text")}>{item.title}</p>
                        <p className={clsx("text-[11px] truncate", isSelected ? "text-white/80" : "text-gray-400")}>{item.description}</p>
                      </div>
                    </div>
                    {isSelected ? (
                      <CornerDownLeft size={14} className="text-white/70" />
                    ) : (
                      <span className="text-[11px] text-gray-400 uppercase font-bold bg-gray-100 px-2 py-0.5 rounded group-hover:bg-primary/10 group-hover:text-primary">
                        {item.category}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">
              <p className="text-sm">No results found for &quot;{query}&quot;</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
