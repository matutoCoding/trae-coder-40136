import { useEffect, useState } from 'react';
import { RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import { useMissedStore } from '@/stores/missedStore';
import { useAppStore } from '@/stores/appStore';
import Empty from '@/components/Empty';
import { LoadingSpinner } from '@/components/Loading';
import { formatTicketNumber, formatDateTime } from '@/utils/format';
import type { QueueTicket } from '@/types';

export default function MissedPage() {
  const { missedTickets, stats, fetchMissed, fetchStats, requeue, voidTicket, loading } = useMissedStore();
  const { showNotification } = useAppStore();
  const [selectedTicket, setSelectedTicket] = useState<QueueTicket | null>(null);

  useEffect(() => {
    fetchMissed();
    fetchStats();
  }, [fetchMissed, fetchStats]);

  const handleRequeue = async (ticket: QueueTicket) => {
    const success = await requeue(ticket.id);
    if (success) {
      showNotification(`已将 ${ticket.ticketNumber} 重新排队`, 'success');
      fetchStats();
    } else {
      showNotification('操作失败', 'error');
    }
  };

  const handleVoid = async (ticket: QueueTicket) => {
    const success = await voidTicket(ticket.id);
    if (success) {
      showNotification(`已作废 ${ticket.ticketNumber}`, 'warning');
      fetchStats();
    } else {
      showNotification('操作失败', 'error');
    }
  };

  const getMissedBadgeColor = (count: number) => {
    if (count >= 3) return 'bg-red-500';
    if (count >= 2) return 'bg-orange-500';
    return 'bg-yellow-500';
  };

  const getConsecutiveBadgeColor = (count: number) => {
    if (count >= 3) return 'bg-red-600';
    if (count >= 2) return 'bg-orange-600';
    return 'bg-yellow-600';
  };

  return (
    <div className="min-h-screen bg-gov-dark p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white">过号管理</h1>
        <button
          onClick={() => { fetchMissed(); fetchStats(); }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gov-light/30 text-gray-300 hover:bg-gov-light/50 transition-colors"
        >
          <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          刷新
        </button>
      </div>

      {loading && (
        <div className="flex justify-center py-8">
          <LoadingSpinner />
        </div>
      )}

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-gov-light/30 rounded-xl border border-gov-light/30 backdrop-blur-sm p-5">
          <p className="text-gray-400 text-sm mb-2">今日过号</p>
          <p className="text-3xl font-bold text-yellow-500">{stats?.todayMissed || 0}</p>
        </div>
        <div className="bg-gov-light/30 rounded-xl border border-gov-light/30 backdrop-blur-sm p-5">
          <p className="text-gray-400 text-sm mb-2">累计过号</p>
          <p className="text-3xl font-bold text-orange-500">{stats?.totalMissed || 0}</p>
        </div>
        <div className="bg-gov-light/30 rounded-xl border border-gov-light/30 backdrop-blur-sm p-5">
          <p className="text-gray-400 text-sm mb-2">自动作废</p>
          <p className="text-3xl font-bold text-red-500">{stats?.autoVoided || 0}</p>
        </div>
      </div>

      <div className="bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gov-light/30">
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">号码</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">车牌号</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">车辆类型</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">过号次数</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">连续过号</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">取号时间</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">操作</th>
              </tr>
            </thead>
            <tbody>
              {missedTickets.length > 0 ? (
                missedTickets.map((ticket) => (
                  <tr
                    key={ticket.id}
                    className={`border-b border-gov-light/20 hover:bg-gov-light/20 transition-colors ${
                      selectedTicket?.id === ticket.id ? 'bg-gov-light/30' : ''
                    }`}
                    onClick={() => setSelectedTicket(ticket)}
                  >
                    <td className="px-6 py-4">
                      <span className="text-xl font-mono font-bold text-gov-glow">
                        {formatTicketNumber(ticket.ticketNumber)}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono text-white">{ticket.vehicle.plateNumber}</td>
                    <td className="px-6 py-4 text-gray-300">{ticket.vehicle.vehicleType}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold text-white ${getMissedBadgeColor(ticket.missedCount)}`}>
                        {ticket.missedCount} 次
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold text-white ${getConsecutiveBadgeColor(ticket.consecutiveMissed)}`}>
                        {ticket.consecutiveMissed} 次
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-400 text-sm">
                      {formatDateTime(ticket.createdAt)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleRequeue(ticket); }}
                          className="p-2 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors"
                          title="重新排队"
                        >
                          <RotateCcw size={16} />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleVoid(ticket); }}
                          className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
                          title="作废"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7}>
                    <Empty description="暂无过号记录" />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
