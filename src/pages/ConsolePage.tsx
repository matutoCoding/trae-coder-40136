import { useState, useEffect } from 'react';
import { Volume2, VolumeX, Mic, AlertTriangle, Check, Users } from 'lucide-react';
import { useQueueStore } from '@/stores/queueStore';
import { useLaneStore } from '@/stores/laneStore';
import { useAppStore } from '@/stores/appStore';
import TicketCard from '@/components/TicketCard';
import Empty from '@/components/Empty';
import { LoadingSpinner } from '@/components/Loading';
import { formatTime, formatTicketNumber, statusLabel, vehicleTypeLabel } from '@/utils/format';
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

  const currentCallingTicket = currentCalling.length > 0 ? currentCalling[0] : null;

  const handleCallNext = async () => {
    if (!selectedLane) {
      showNotification('请先选择检测线', 'warning');
      return;
    }
    if (currentCallingTicket) {
      showNotification('当前还有未处理的叫号，请先完成或过号', 'warning');
      return;
    }
    const ticket = await callNext(selectedLane);
    if (ticket) {
      addLog(`叫号：${ticket.ticketNumber} - ${ticket.vehicle.plateNumber} (${vehicleTypeLabel(ticket.vehicle.vehicleType)})`, 'success');
      showNotification(`已叫号 ${ticket.ticketNumber} - ${ticket.vehicle.plateNumber}`, 'success');
    } else {
      showNotification('没有等待的车辆', 'info');
    }
  };

  const handleRecall = async () => {
    const targetTicket = currentCallingTicket || selectedTicket;
    if (!targetTicket) {
      showNotification('请先叫号或选择要重叫的号码', 'warning');
      return;
    }
    const ticket = await recall(targetTicket.id);
    if (ticket) {
      addLog(`重叫：${ticket.ticketNumber} - ${ticket.vehicle.plateNumber}`, 'info');
      showNotification(`已重新叫号 ${ticket.ticketNumber}`, 'success');
    }
  };

  const handleMissed = async () => {
    const targetTicket = currentCallingTicket || selectedTicket;
    if (!targetTicket) {
      showNotification('请先叫号或选择要过号的号码', 'warning');
      return;
    }
    const ticket = await markMissed(targetTicket.id);
    if (ticket) {
      if (ticket.status === 'void') {
        addLog(`作废：${ticket.ticketNumber}（连续过号${ticket.consecutiveMissed}次，自动作废）`, 'error');
        showNotification(`${ticket.ticketNumber} 连续过号${ticket.consecutiveMissed}次，已自动作废`, 'error');
      } else {
        addLog(`过号：${ticket.ticketNumber}（连续第${ticket.consecutiveMissed}次）`, 'warning');
        showNotification(`已标记过号 ${ticket.ticketNumber}（连续第${ticket.consecutiveMissed}次）`, 'warning');
      }
      setSelectedTicket(null);
    }
  };

  const handleComplete = async () => {
    const targetTicket = currentCallingTicket || selectedTicket;
    if (!targetTicket) {
      showNotification('请先叫号或选择要完成的号码', 'warning');
      return;
    }
    const success = await complete({
      ticketId: targetTicket.id,
      result: 'pass',
      inspector: '系统',
    });
    if (success) {
      addLog(`完成：${targetTicket.ticketNumber} - ${targetTicket.vehicle.plateNumber}，已创建检测记录`, 'success');
      showNotification(`检测完成 ${targetTicket.ticketNumber}，请到合格标核发页面核发`, 'success');
      setSelectedTicket(null);
    }
  };

  const waitingTickets = tickets.filter((t) => t.status === 'waiting');
  const currentLane = lanes.find((l) => l.id === selectedLane);
  const assignedLaneName = currentCallingTicket 
    ? lanes.find((l) => l.id === currentCallingTicket.assignedLaneId)?.name || currentLane?.name
    : currentLane?.name;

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
            <Users size={18} />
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
          <div className={`flex-1 rounded-2xl border backdrop-blur-sm p-6 flex flex-col items-center justify-center transition-all ${
            currentCallingTicket 
              ? 'bg-gradient-to-br from-gov-accent/30 to-purple-600/20 border-gov-glow/50' 
              : 'bg-gov-light/30 border-gov-light/30'
          }`}>
            <p className="text-gray-400 mb-4">当前叫号</p>
            {currentCallingTicket ? (
              <div className="text-center animate-pulse">
                <p className="text-7xl font-mono font-bold text-gov-glow mb-4 tracking-wider">
                  {formatTicketNumber(currentCallingTicket.ticketNumber)}
                </p>
                <p className="text-3xl font-mono text-white mb-2">
                  {currentCallingTicket.vehicle.plateNumber}
                </p>
                <p className="text-lg text-gray-300">
                  {vehicleTypeLabel(currentCallingTicket.vehicle.vehicleType)}
                </p>
                <p className="text-gov-glow mt-4 text-lg font-medium">
                  {assignedLaneName}
                </p>
                {currentCallingTicket.consecutiveMissed > 0 && (
                  <p className="mt-3 text-sm text-yellow-400">
                    ⚠ 已连续过号 {currentCallingTicket.consecutiveMissed} 次（再不过来将作废）
                  </p>
                )}
              </div>
            ) : (
              <div className="text-center">
                <p className="text-5xl text-gray-600 mb-3">--</p>
                <p className="text-gray-500">点击"叫号"按钮开始叫号</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={handleCallNext}
              disabled={!!currentCallingTicket}
              className={`py-4 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 text-lg ${
                currentCallingTicket 
                  ? 'bg-gray-600 text-gray-400 cursor-not-allowed' 
                  : 'bg-gov-accent text-white hover:bg-gov-glow'
              }`}
            >
              <Mic size={22} />
              叫下一个
            </button>
            <button
              onClick={handleRecall}
              disabled={!currentCallingTicket && !selectedTicket}
              className={`py-4 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 text-lg ${
                !currentCallingTicket && !selectedTicket
                  ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                  : 'bg-blue-600 text-white hover:bg-blue-500'
              }`}
            >
              <Volume2 size={22} />
              重叫当前
            </button>
            <button
              onClick={handleMissed}
              disabled={!currentCallingTicket && !selectedTicket}
              className={`py-4 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 text-lg ${
                !currentCallingTicket && !selectedTicket
                  ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                  : 'bg-yellow-600 text-white hover:bg-yellow-500'
              }`}
            >
              <AlertTriangle size={22} />
              过号（当前）
            </button>
            <button
              onClick={handleComplete}
              disabled={!currentCallingTicket && !selectedTicket}
              className={`py-4 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 text-lg ${
                !currentCallingTicket && !selectedTicket
                  ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                  : 'bg-green-600 text-white hover:bg-green-500'
              }`}
            >
              <Check size={22} />
              完成检测
            </button>
          </div>

          <div className="bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm p-4 flex-1 overflow-y-auto">
            <h3 className="text-sm font-medium text-gray-400 mb-3">操作日志</h3>
            <div className="space-y-2">
              {logs.map((log, i) => (
                <div key={i} className="text-xs flex gap-2">
                  <span className="text-gray-500 flex-shrink-0">{log.time}</span>
                  <span className={`${
                    log.type === 'success' ? 'text-green-400' :
                    log.type === 'warning' ? 'text-yellow-400' :
                    log.type === 'error' ? 'text-red-400' : 'text-gray-400'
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
            <Check size={18} />
            检测完成/进行中 ({processingTickets.length})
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
                  <p className="text-sm text-gray-400 mt-1">{lanes.find(l => l.id === ticket.assignedLaneId)?.name}</p>
                </div>
              ))
            ) : (
              <Empty description="暂无已完成检测的车辆" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
