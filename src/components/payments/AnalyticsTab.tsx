import { BarChart3, Clock, Syringe, Users } from 'lucide-react';
import { useState } from 'react';
import { ka } from '~/i18n/ka';
import { localize } from '~/lib/terminology';
import { cn } from '~/lib/utils';
import { PassiveClientsSection } from './PassiveClientsSection';
import { PopularProceduresSection } from './PopularProceduresSection';
import { SpecialistPerformanceSection } from './SpecialistPerformanceSection';
import { TopClientsSection } from './TopClientsSection';

type AnalyticsSubTab = 'topClients' | 'passive' | 'procedures' | 'specialist';

interface AnalyticsTabProps {
  startDate: string;
  endDate: string;
  specialistId: string;
}

const subTabs: { key: AnalyticsSubTab; label: string; icon: typeof Users }[] = [
  { key: 'topClients', label: ka.analytics.topClients, icon: Users },
  { key: 'passive', label: ka.analytics.passiveClients, icon: Clock },
  { key: 'procedures', label: ka.analytics.popularProcedures, icon: Syringe },
  { key: 'specialist', label: ka.analytics.specialistPerformance, icon: BarChart3 },
];

export function AnalyticsTab({ startDate, endDate, specialistId }: AnalyticsTabProps) {
  const [activeTab, setActiveTab] = useState<AnalyticsSubTab>('topClients');

  return (
    <div className="space-y-4">
      <div className="flex gap-1 overflow-x-auto">
        {subTabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors',
              activeTab === t.key
                ? 'bg-primary-100 text-primary-700'
                : 'text-gray-500 hover:bg-cream-100 hover:text-gray-700',
            )}
          >
            <t.icon size={14} />
            {localize(t.label)}
          </button>
        ))}
      </div>

      {activeTab === 'topClients' && <TopClientsSection startDate={startDate} endDate={endDate} />}
      {activeTab === 'passive' && <PassiveClientsSection />}
      {activeTab === 'procedures' && (
        <PopularProceduresSection
          startDate={startDate}
          endDate={endDate}
          specialistId={specialistId}
        />
      )}
      {activeTab === 'specialist' && (
        <SpecialistPerformanceSection startDate={startDate} endDate={endDate} />
      )}
    </div>
  );
}
