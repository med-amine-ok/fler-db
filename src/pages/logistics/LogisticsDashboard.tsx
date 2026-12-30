import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, ArrowLeft, X } from 'lucide-react';
import { clsx } from 'clsx';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { PageState } from '../../components/ui/States';
import { ResourceIcon } from '../../components/ResourceIcon';
import { useLoad } from '../../hooks/useLoad';
import { useAccess } from '../../lib/access';
import { LOGISTICS_TYPES, loadContacts, ownerName, statusVariant } from '../../lib/data';
import { advancedMatch } from '../../utils/search';

const isPending = (status: string | null) => status !== 'booked' && status !== 'available';

export const LogisticsDashboard = () => {
    const navigate = useNavigate();
    const { season, canWrite } = useAccess();
    const [searchTerm, setSearchTerm] = useState('');
    const [activeFilter, setActiveFilter] = useState<string>('all');
    const [typeFilter, setTypeFilter] = useState<string>('all');
    const load = useCallback(() => loadContacts('logistics', season.id), [season.id]);
    const { data: resources, error, reload } = useLoad(load);

    if (!resources) return <PageState error={error} reload={reload} />;

    const filteredData = resources.filter(r => {
        const matchesSearch = advancedMatch(r, searchTerm);
        const matchesStatus = activeFilter === 'all' || (activeFilter === 'pending' ? isPending(r.status) : r.status === activeFilter);
        const matchesType = typeFilter === 'all' || r.type === typeFilter;
        return matchesSearch && matchesStatus && matchesType;
    });


    const booked = resources.filter(r => r.status === 'booked').length;
    const available = resources.filter(r => r.status === 'available').length;
    const pending = resources.filter(r => isPending(r.status)).length;

    return (
        <div className="space-y-6 md:space-y-8 px-1 md:px-0 w-full max-w-7xl mx-auto pb-12">
            <div className="flex flex-col gap-3">
                <button 
                  onClick={() => navigate('/home')}
                  className="flex items-center gap-1.5 min-h-11 text-gray-500 hover:text-text text-xs md:text-sm font-semibold transition-colors w-fit"
                >
                  <ArrowLeft size={16} /> Back to Dashboard
                </button>
                
                <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
                    <div className="space-y-1">
                        <h1 className="text-2xl md:text-3xl font-extrabold text-text tracking-tight">Logistics Registry</h1>
                        <p className="text-xs md:text-sm text-gray-500">Coordinate and verify venues, accommodation, catering, and materials.</p>
                    </div>
                    {canWrite && <Button
                      onClick={() => navigate('/teams/logistics/add')}
                      className="shadow-lg shrink-0 rounded-xl"
                    >
                        <Plus size={16} className="mr-1" /> Add Logistics Resource
                    </Button>}
                </div>
            </div>

            {/* Quick Status Funnel */}
            <div className="grid grid-cols-3 gap-2 md:gap-4">
                {[
                  { name: 'Booked', count: booked, color: 'border-emerald-500 bg-emerald-50/20 text-emerald-700', value: 'booked' },
                  { name: 'Available', count: available, color: 'border-blue-500 bg-blue-50/20 text-blue-700', value: 'available' },
                  { name: 'Pending Review', count: pending, color: 'border-amber-500 bg-amber-50/20 text-amber-700', value: 'pending' }
                ].map(stage => (
                  <button
                    key={stage.name}
                    aria-pressed={activeFilter === stage.value}
                    onClick={() => setActiveFilter(activeFilter === stage.value ? 'all' : stage.value)}
                    className={clsx(
                      "p-3 md:p-4 border-l-4 rounded-xl text-left shadow-sm hover:shadow-md transition-all space-y-1 relative bg-white",
                      stage.color,
                      activeFilter === stage.value ? 'ring-2 ring-primary/20 scale-[1.02]' : ''
                    )}
                  >
                    <span className="text-[11px] md:text-xs font-bold uppercase tracking-wider block ">{stage.name}</span>
                    <span className="text-xl md:text-2xl font-black block mt-1">{stage.count}</span>
                  </button>
                ))}
            </div>

            {/* Main Registry Card */}
            <Card className="border-0 shadow-lg rounded-2xl overflow-hidden bg-white">
                <div className="p-4 md:p-5 border-b border-gray-100 flex flex-col lg:flex-row gap-4 items-center justify-between">
                    <div className="relative lg:flex-1 w-full">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
                        <input
                            aria-label="Search logistics"
                            type="text" 
                            placeholder="Search resources, venues, contacts, details..." 
                            className="w-full pl-10 pr-10 h-11 rounded-xl border border-gray-200 focus:border-primary outline-none text-xs md:text-sm transition-all"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                onClick={() => setSearchTerm('')}
                                className="absolute right-0 top-1/2 -translate-y-1/2 p-3 text-gray-500 hover:text-gray-600 transition-colors"
                                aria-label="Clear search"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>
                    
                    {/* Type Filter Chips */}
                    <div className="flex gap-2 w-full lg:w-auto overflow-x-auto pb-1 lg:pb-0">
                        {[{ value: 'all', label: 'All Types' }, ...LOGISTICS_TYPES].map((t) => (
                            <button
                                key={t.value}
                                aria-pressed={typeFilter === t.value}
                                onClick={() => setTypeFilter(t.value)}
                                className={clsx(
                                    "px-3 py-1.5 min-h-11 md:min-h-0 text-xs font-bold rounded-lg transition-all whitespace-nowrap",
                                    typeFilter === t.value ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                                )}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>
                </div>

                {filteredData.length === 0 ? (
                    <div className="text-center py-12 text-gray-500 text-sm font-medium">No logistical resources match the current filter state.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs md:text-sm">
                            <thead className="bg-gray-50 text-gray-500 font-bold border-b border-gray-100">
                                <tr>
                                    <th className="p-4 pl-6">Resource Name</th>
                                    <th className="p-4">Type</th>
                                    <th className="p-4">Event</th>
                                    <th className="p-4">Status</th>
                                    <th className="p-4">Assigned Officer</th>
                                    <th className="p-4 pr-6">Contact / Notes</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 font-medium">
                                {filteredData.map((item) => (
                                    <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="p-4 pl-6 font-bold text-text">{item.name}</td>
                                        <td className="p-4 text-gray-500 capitalize">
                                            <span className="flex items-center gap-1.5">
                                                <ResourceIcon type={item.type} />
                                                {item.type}
                                            </span>
                                        </td>
                                        <td className="p-4 text-gray-500">{item.events?.name || '-'}</td>
                                        <td className="p-4">
                                            <Badge variant={statusVariant(item.status)} className="uppercase">
                                                {item.status || 'Pending'}
                                            </Badge>
                                        </td>
                                        <td className="p-4 text-gray-500">{ownerName(item)}</td>
                                        <td className="p-4 pr-6 text-gray-500 truncate max-w-xs">{item.contact || item.notes || '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>
        </div>
    );
};
