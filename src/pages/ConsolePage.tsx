import { useState, useEffect } from 'react';
import { Volume2, VolumeX, Mic, MicOff, SkipForward, Check, AlertTriangle } from 'lucide-react';
import { useQueueStore } from '@/stores/queueStore';
import { useLaneStore } from '@/stores/laneStore';
import { useAppStore } from '@/stores/appStore';
import TicketCard from '@/components/TicketCard';
import Empty from '@/components/Empty';
import { LoadingSpinner } from '@/components/Loading';
import { formatTime, formatTicketNumber, statusLabel } from '@/utils/format';
import type { QueueTicket } from '@/types';

export default function ConsolePage() {
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [selectedLane, setSelectedLane] = useState<string>('');
  const [selectedTicket, setSelectedTicket] = useState<QueueTicket | null>(null);
  const [logs, setLogs] = useState<{ time: string; message: string; type: string }[]>([]);
  const { tickets, currentCalling, processingTickets, fetchQueue, fetchCurrentCalling, fetchProcessing, callNext, recall, markMissed, complete, loading } = useQueueStore();
  const { lanes, fetchLanes } = useLaneStore();
  const { showNotification } = useAppStore();

  useEffect(() => {
    fetchQueue();
    fetchCurrentCalling();
    fetchProcessing();
    fetchLanes();
  }, [fetchQueue, fetchCurrentCalling, fetchProcessing, fetchLanes]);

  useEffect(() => {
    if (lanes.length > 0 && !selectedLane) {
      setSelectedLane(lanes[0].id);
    }
  }, [lanes, selectedLane]);

  const addLog = (message: string, type = 'info') => {
    setLogs((prev) => [
      { time: formatTime(new Date()), message, type },
      ...prev.slice(0, 49),
    ]);
  };

  const handleCallNext = async () => {
    if (!selectedLane) {
      showNotification('请先选择检测线', 'warning');
      return;
    }
    const ticket = await callNext(selectedLane);
    if (ticket) {
      addLog(`叫号：${ticket.ticketNumber} - ${ticket.vehicle.plateNumber}`, 'success');
      showNotification(`已叫号 ${ticket.ticketNumber}`, 'success');
    } else {
      showNotification('没有等待的车辆', 'info');
    }
  };

  const handleRecall = async () => {
    if (!selectedTicket) {
      showNotification('请先选择要重叫的号码', 'warning');
      return;
    }
    const ticket = await recall(selectedTicket.id);
    if (ticket) {
      addLog(`重叫：${ticket.ticketNumber}`, 'info');
      showNotification('已重新叫号', 'success');
    }
  };

  const handleMissed = async () => {
    if (!selectedTicket) {
      showNotification('请先选择要过号的号码', 'warning');
      return;
    }
    const ticket = await markMissed(selectedTicket.id);
    if (ticket) {
      addLog(`过号：${ticket.ticketNumber}（第${ticket.missedCount}次）`, 'warning');
      showNotification(`已标记过号 ${ticket.ticketNumber}`, 'warning');
      setSelectedTicket(null);
    }
  };

  const handleComplete = async () => {
    if (!selectedTicket) {
      showNotification('请先选择要完成的号码', 'warning');
      return;
    }
    const success = await complete({
      ticketId: selectedTicket.id,
      result: 'pass',
      inspector: '系统',
    });
    if (success) {
      addLog(`完成：${selectedTicket.ticketNumber}`, 'success');
      showNotification('检测完成', 'success');
      setSelectedTicket(null);
    }
  };

  const waitingTickets = tickets.filter((t) => t.status === 'waiting');
  const currentLane = lanes.find((l) => l.id === selectedLane);

  return (
    <div className="min-h-screen bg-gov-dark p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white">叫号控制台</h1>
        <div className="flex items-center gap-4">
          <select
            value={selectedLane}
            onChange={(e) => setSelectedLane(e.target.value)}
            className="px-4 py-2 rounded-lg bg-gov border border-gov-light/30 text-white"
          >
            {lanes.map((lane) => (
              <option key={lane.id} value={lane.id}>{lane.name}</option>
            ))}
          </select>
          <button
            onClick={() => setVoiceEnabled(!voiceEnabled)}
            className={`p-2 rounded-lg transition-colors ${
              voiceEnabled ? 'bg-gov-accent text-white' : 'bg-gov-light/30 text-gray-400'
            }`}
          >
            {voiceEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
        </div>
      </div>

      {loading && (
        <div className="flex justify-center py-8">
          <LoadingSpinner />
        </div>
      )}

      <div className="grid grid-cols-12 gap-6 h-[calc(100vh-180px)]">
        <div className="col-span-4 bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm p-4 flex flex-col">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />
            等待队列 ({waitingTickets.length})
          </h2>
          <div className="flex-1 overflow-y-auto space-y-3">
            {waitingTickets.length > 0 ? (
              waitingTickets.map((ticket) => (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  selected={selectedTicket?.id === ticket.id}
                  onClick={() => setSelectedTicket(ticket)}
                />
              ))
            ) : (
              <Empty description="暂无等待车辆" />
            )}
          </div>
        </div>

        <div className="col-span-4 flex flex-col gap-6">
          <div className="flex-1 bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm p-6 flex flex-col items-center justify-center">
            <p className="text-gray-400 mb-4">当前叫号</p>
            {currentCalling.length > 0 ? (
              <div className="text-center animate-pulse">
                <p className="text-6xl font-mono font-bold text-gov-glow mb-4">
                  {formatTicketNumber(currentCalling[0].ticketNumber)}
                </p>
                <p className="text-2xl font-mono text-white">
                  {currentCalling[0].vehicle.plateNumber}
                </p>
                <p className="text-gov-glow mt-2">{currentLane?.name}</p>
              </div>
            ) : (
              <p className="text-4xl text-gray-500">--</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={handleCallNext}
              className="py-4 rounded-xl bg-gov-accent text-white font-medium hover:bg-gov-glow transition-colors flex items-center justify-center gap-2"
            >
              <Mic size={20} />
              叫号
            </button>
            <button
              onClick={handleRecall}
              className="py-4 rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-500 transition-colors flex items-center justify-center gap-2"
            >
              <MicOff size={20} />
              重叫
            </button>
            <button
              onClick={handleMissed}
              className="py-4 rounded-xl bg-yellow-600 text-white font-medium hover:bg-yellow-500 transition-colors flex items-center justify-center gap-2"
            >
              <AlertTriangle size={20} />
              过号
            </button>
            <button
              onClick={handleComplete}
              className="py-4 rounded-xl bg-green-600 text-white font-medium hover:bg-green-500 transition-colors flex items-center justify-center gap-2"
            >
              <Check size={20} />
              完成
            </button>
          </div>

          <div className="bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm p-4 flex-1 overflow-y-auto">
            <h3 className="text-sm font-medium text-gray-400 mb-3">操作日志</h3>
            <div className="space-y-2">
              {logs.map((log, i) => (
                <div key={i} className="text-xs flex gap-2">
                  <span className="text-gray-500">{log.time}</span>
                  <span className={`${
                    log.type === 'success' ? 'text-green-400' :
                    log.type === 'warning' ? 'text-yellow-400' : 'text-gray-400'
                  }`}>{log.message}</span>
                </div>
              ))}
              {logs.length === 0 && (
                <p className="text-gray-500 text-sm">暂无操作记录</p>
              )}
            </div>
          </div>
        </div>

        <div className="col-span-4 bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm p-4 flex flex-col">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            正在检测 ({processingTickets.length})
          </h2>
          <div className="flex-1 overflow-y-auto space-y-3">
            {processingTickets.length > 0 ? (
              processingTickets.map((ticket) => (
                <div
                  key={ticket.id}
                  className="p-4 rounded-xl bg-gov border border-green-500/30"
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xl font-mono font-bold text-gov-glow">
                      {formatTicketNumber(ticket.ticketNumber)}
                    </span>
                    <span className="px-2 py-1 rounded-full text-xs bg-green-500/20 text-green-400">
                      {statusLabel(ticket.status)}
                    </span>
                  </div>
                  <p className="font-mono text-white">{ticket.vehicle.plateNumber}</p>
                  <p className="text-sm text-gray-400 mt-1">{currentLane?.name}</p>
                </div>
              ))
            ) : (
              <Empty description="暂无正在检测的车辆" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
