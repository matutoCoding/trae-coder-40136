import type { TimeSlot } from '@/types';
import { formatTime } from '@/utils/format';

interface SlotBarProps {
  slot: TimeSlot;
  onClick?: () => void;
  selected?: boolean;
  startHour?: number;
  endHour?: number;
}

const statusColors: Record<string, string> = {
  scheduled: 'bg-blue-500',
  in_progress: 'bg-green-500',
  completed: 'bg-gray-500',
  cancelled: 'bg-red-500',
};

export default function SlotBar({ slot, onClick, selected, startHour = 9, endHour = 18 }: SlotBarProps) {
  const totalMinutes = (endHour - startHour) * 60;
  
  const start = new Date(slot.startTime);
  const end = new Date(slot.endTime);
  
  const startMinutes = (start.getHours() - startHour) * 60 + start.getMinutes();
  const durationMinutes = (end.getTime() - start.getTime()) / 60000;
  
  const leftPercent = Math.max(0, (startMinutes / totalMinutes) * 100);
  const widthPercent = Math.min(100 - leftPercent, (durationMinutes / totalMinutes) * 100);

  return (
    <div
      onClick={onClick}
      className={`absolute top-1 bottom-1 rounded-lg cursor-pointer transition-all duration-200
        ${statusColors[slot.status]}
        ${slot.isMerged ? 'bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 border-2 border-dashed border-yellow-400' : ''}
        ${selected ? 'ring-2 ring-white ring-offset-2 ring-offset-gov scale-y-110 z-10' : 'hover:brightness-110'}
      `}
      style={{
        left: `${leftPercent}%`,
        width: `${widthPercent}%`,
      }}
    >
      <div className="h-full p-2 flex flex-col justify-center overflow-hidden">
        <p className="text-xs text-white font-medium truncate">
          {slot.ticket?.vehicle.plateNumber || slot.item?.name || '空闲'}
        </p>
        <p className="text-[10px] text-white/80 truncate">
          {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
        </p>
      </div>
    </div>
  );
}
