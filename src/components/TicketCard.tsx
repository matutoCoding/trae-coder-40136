import type { QueueTicket } from '@/types';
import { formatTicketNumber, vehicleTypeLabel, statusLabel, statusColor } from '@/utils/format';

interface TicketCardProps {
  ticket: QueueTicket;
  onClick?: () => void;
  selected?: boolean;
}

export default function TicketCard({ ticket, onClick, selected }: TicketCardProps) {
  const statusBg = {
    waiting: 'border-yellow-500/50 bg-yellow-500/10',
    calling: 'border-blue-500/50 bg-blue-500/10',
    processing: 'border-green-500/50 bg-green-500/10',
    missed: 'border-red-500/50 bg-red-500/10',
    completed: 'border-gray-500/50 bg-gray-500/10',
    void: 'border-gray-500/30 bg-gray-500/5',
  };

  return (
    <div
      onClick={onClick}
      className={`p-4 rounded-xl border-2 transition-all duration-200 cursor-pointer
        ${statusBg[ticket.status] || statusBg.waiting}
        ${selected ? 'ring-2 ring-gov-glow scale-105' : 'hover:scale-102'}
        backdrop-blur-sm`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-2xl font-bold font-mono text-gov-glow">
          {formatTicketNumber(ticket.ticketNumber)}
        </span>
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColor(ticket.status)}`}>
          {statusLabel(ticket.status)}
        </span>
      </div>
      <div className="space-y-1 text-sm text-gray-300">
        <div className="flex justify-between">
          <span>车牌号</span>
          <span className="font-mono text-white">{ticket.vehicle.plateNumber}</span>
        </div>
        <div className="flex justify-between">
          <span>车辆类型</span>
          <span>{vehicleTypeLabel(ticket.vehicle.vehicleType)}</span>
        </div>
        <div className="flex justify-between">
          <span>当前位置</span>
          <span className="text-white">#{ticket.position}</span>
        </div>
        {ticket.missedCount > 0 && (
          <div className="flex justify-between text-red-400">
            <span>过号次数</span>
            <span>{ticket.missedCount}次</span>
          </div>
        )}
      </div>
    </div>
  );
}
