import { CalendarPlus, Search, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import { useDebounce } from '~/lib/hooks/useDebounce';
import { formatPhoneDisplay } from '~/lib/utils/phone';

interface ClientListItem {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  notes: string | null;
  createdAt: string;
}

export function ClientsPage() {
  const navigate = useNavigate();
  const [clients, setClients] = useState<ClientListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    setLoading(true);
    api.clients
      .list(debouncedQuery || undefined)
      .then((data) => setClients(Array.isArray(data) ? (data as ClientListItem[]) : []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [debouncedQuery]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">{ka.client.list}</h1>

      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder={ka.client.search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full pl-9 pr-3 py-2 rounded-lg border border-cream-300 bg-white text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
        />
      </div>

      <div className="bg-white rounded-xl border border-cream-200 divide-y divide-cream-100">
        {loading ? (
          <div className="p-8 text-center text-gray-400">{ka.common.loading}</div>
        ) : clients.length === 0 ? (
          <div className="p-8 text-center text-gray-400">{ka.client.notFound}</div>
        ) : (
          clients.map((client) => (
            <Link
              key={client.id}
              to={`/clients/${client.id}`}
              className="flex items-center gap-3 p-4 hover:bg-cream-50 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                <User size={18} className="text-primary-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900">
                  {client.firstName} {client.lastName}
                </p>
                <p className="text-sm text-gray-500">{formatPhoneDisplay(client.phone)}</p>
              </div>
              <button
                type="button"
                title={ka.client.newAppointment}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  navigate(`/appointments/new?clientId=${client.id}`);
                }}
                className="p-2 rounded-lg hover:bg-cream-200 text-gray-400 hover:text-primary-600 transition-colors"
              >
                <CalendarPlus size={18} />
              </button>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
