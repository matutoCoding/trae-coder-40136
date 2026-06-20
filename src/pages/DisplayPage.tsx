import { useEffect, useState } from 'react';
import { useQueueStore } from '@/stores/queueStore';
import { useLaneStore } from '@/stores/laneStore';
import { useMissedStore } from '@/stores/missedStore';
import CallingDisplay from '@/components/CallingDisplay';
import TicketCard from '@/components/TicketCard';
import LaneCard from '@/components/LaneCard';
import { LoadingSpinner } from '@/components/Loading';
import { formatDateTime, formatDate } from '@/utils/format';

export default function DisplayPage() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const { tickets, currentCalling, fetchQueue, fetchCurrentCalling, loading } = useQueueStore();
  const { laneStatus, fetchLaneStatus } = useLaneStore();
  const { missedTickets, fetchMissed } = useMissedStore();

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    fetchQueue();
    fetchCurrentCalling();
    fetchLaneStatus();
    fetchMissed();
    const refresh = setInterval(() => {
      fetchQueue();
      fetchCurrentCalling();
      fetchLaneStatus();
      fetchMissed();
    }, 5000);
    return () => clearInterval(refresh);
  }, [fetchQueue, fetchCurrentCalling, fetchLaneStatus, fetchMissed]);

  const waitingTickets = tickets.filter((t) => t.status === 'waiting').slice(0, 10);
  const mainCalling = currentCalling[0] || null;
  const mainLane = mainCalling?.assignedLaneId
    ? laneStatus.find((l) => l.lane.id === mainCalling.assignedLaneId)?.lane.name
    : undefined;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gov-dark via-gov to-gov-light p-6">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">车辆检测叫号大屏</h1>
          <p className="text-gray-400">{formatDate(currentTime)}</p>
        </div>
        <div className="text-right">
          <p className="text-5xl font-mono font-bold text-gov-glow">
            {currentTime.toLocaleTimeString('zh-CN')}
          </p>
        </div>
      </header>

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gov-dark/50 z-50">
          <LoadingSpinner size="lg" />
        </div>
      )}

      <div className="grid grid-cols-12 gap-6 h-[calc(100vh-220px)]">
        <div className="col-span-4 bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm">
          <CallingDisplay ticket={mainCalling} laneName={mainLane} />
        </div>

        <div className="col-span-5 flex flex-col gap-6">
          <div className="flex-1 bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm p-6 overflow-hidden">
            <h2 className="text-xl font-semibold text-white mb-4">等待队列</h2>
            <div className="flex gap-4 overflow-x-auto pb-4">
              {waitingTickets.length > 0 ? (
                waitingTickets.map((ticket) => (
                  <div key={ticket.id} className="flex-shrink-0 w-64">
                    <TicketCard ticket={ticket} />
                  </div>
                ))
              ) : (
                <div className="flex-1 flex items-center justify-center text-gray-500">
                  暂无等待车辆
                </div>
              )}
            </div>
          </div>

          <div className="h-20 bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm p-4 overflow-hidden">
            <div className="flex items-center gap-4 h-full">
              <span className="text-yellow-500 font-medium flex-shrink-0">过号提醒：</span>
              <div className="overflow-hidden flex-1">
                <div className="animate-marquee whitespace-nowrap">
                  {missedTickets.length > 0 ? (
                    missedTickets.map((t) => (
                      <span key={t.id} className="mr-8 text-yellow-400">
                        {t.ticketNumber} - {t.vehicle.plateNumber} 已过号，请尽快前往
                      </span>
                    ))
                  ) : (
                    <span className="text-gray-500">暂无过号车辆</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-span-3 bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm p-6 overflow-y-auto">
          <h2 className="text-xl font-semibold text-white mb-4">检测线状态</h2>
          <div className="space-y-4">
            {laneStatus.map(({ lane, currentTicket }) => (
              <LaneCard
                key={lane.id}
                lane={lane}
                currentPlate={currentTicket?.vehicle.plateNumber}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
