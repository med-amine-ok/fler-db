import { CircleDot, Coffee, Gift, Home, Hotel, Truck } from 'lucide-react';

export const ResourceIcon = ({ type }: { type?: string | null }) => {
  switch (type) {
    case 'hotel': return <Hotel size={16} className="text-blue-500 shrink-0" />;
    case 'salle': return <Home size={16} className="text-purple-500 shrink-0" />;
    case 'food': return <Coffee size={16} className="text-amber-500 shrink-0" />;
    case 'goodies': return <Gift size={16} className="text-pink-500 shrink-0" />;
    case 'passage': return <Truck size={16} className="text-emerald-500 shrink-0" />;
    default: return <CircleDot size={16} className="text-gray-500 shrink-0" />;
  }
};
