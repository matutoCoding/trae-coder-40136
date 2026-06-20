import type { InspectionLane, LaneStatus } from '@/types';
import { statusLabel } from '@/utils/format';

interface LaneCardProps {
  lane: InspectionLane;
  currentPlate?: string;
  onClick?: () => void;
}

const statusIndicator: Record<LaneStatus, string> = {
  active: 'bg-green-500',
  inactive: 'bg-gray-500',
  maintenance: 'bg-orange-500',
};

const laneTypeLabel: Record<string, string> = {
  comprehensive: '综合检测',
  safety: '安全检测',
  emission: '尾气检测',
};

export default function LaneCard({ lane, currentPlate, onClick }: LaneCardProps) {
  return (
    <div
      onClick={onClick}
      className="p-4 rounded-xl bg-gov-light/50 border border-gov-light/30 backdrop-blur-sm
        hover:bg-gov-light/70 transition-all duration-200 cursor-pointer"
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-lg font-semibold text-white">{lane.name}</h3>
          <p className="text-sm text-gray-400 font-mono">{lane.code}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <div className={`w-3 h-3 rounded-full ${statusIndicator[lane.status]}`} />
            {lane.status === 'active' && (
              <div className={`absolute inset-0 w-3 h-3 rounded-full ${statusIndicator[lane.status]} animate-ping opacity-75`} />
            )}
          </div>
          <span className="text-xs text-gray-400">{statusLabel(lane.status)}</span>
        </div>
      </div>
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm">
          <span className="px-2 py-0.5 rounded bg-gov-accent/20 text-gov-glow text-xs">
            {laneTypeLabel[lane.type]}
          </span>
        </div>
        {currentPlate && (
          <div className="mt-3 p-3 rounded-lg bg-gov-dark/50 border border-gov-glow/30">
            <p className="text-xs text-gray-400 mb-1">正在检测</p>
            <p className="text-lg font-mono font-bold text-gov-glow">{currentPlate}</p>
          </div>
        )}
        {lane.items.length > 0 && (
          <div className="mt-3">
            <p className="text-xs text-gray-400 mb-2">检测项</p>
            <div className="flex flex-wrap gap-1">
              {lane.items.slice(0, 3).map((item) => (
                <span key={item.id} className="px-2 py-0.5 rounded bg-gov/50 text-xs text-gray-300">
                  {item.name}
                </span>
              ))}
              {lane.items.length > 3 && (
                <span className="px-2 py-0.5 rounded bg-gov/50 text-xs text-gray-400">
                  +{lane.items.length - 3}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
