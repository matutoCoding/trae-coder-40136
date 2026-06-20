import { useEffect, useState } from 'react';
import { useSlotStore } from '@/stores/slotStore';
import { useLaneStore } from '@/stores/laneStore';
import SlotBar from '@/components/SlotBar';
import Empty from '@/components/Empty';
import { LoadingSpinner } from '@/components/Loading';
import { formatDate, formatTime } from '@/utils/format';
import type { TimeSlot, InspectionLane } from '@/types';

export default function SchedulePage() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedLane, setSelectedLane] = useState<string>('');
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const { slots, fetchSlots, loading } = useSlotStore();
  const { lanes, fetchLanes } = useLaneStore();

  useEffect(() => {
    fetchLanes();
  }, [fetchLanes]);

  useEffect(() => {
    if (lanes.length > 0 && !selectedLane) {
      setSelectedLane(lanes[0].id);
    }
  }, [lanes, selectedLane]);

  useEffect(() => {
    if (selectedLane) {
      fetchSlots({
        laneId: selectedLane,
        date: formatDate(selectedDate),
      });
    }
  }, [selectedLane, selectedDate, fetchSlots]);

  const hours = Array.from({ length: 9 }, (_, i) => i + 9);
  const mergedSlots = slots.filter((s) => s.isMerged);
  const normalSlots = slots.filter((s) => !s.isMerged);

  const handleSlotClick = (slot: TimeSlot) => {
    setSelectedSlots((prev) =>
      prev.includes(slot.id)
        ? prev.filter((id) => id !== slot.id)
        : [...prev, slot.id]
    );
  };

  const getProgress = (lane: InspectionLane) => {
    const laneSlots = slots.filter((s) => s.laneId === lane.id);
    const completed = laneSlots.filter((s) => s.status === 'completed').length;
    const total = laneSlots.length;
    return total > 0 ? Math.round((completed / total) * 100) : 0;
  };

  return (
    <div className="min-h-screen bg-gov-dark p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white">排期日历</h1>
        <div className="flex gap-3">
          <input
            type="date"
            value={formatDate(selectedDate).replace(/\//g, '-')}
            onChange={(e) => setSelectedDate(new Date(e.target.value))}
            className="px-4 py-2 rounded-lg bg-gov border border-gov-light/30 text-white"
          />
        </div>
      </div>

      {loading && (
        <div className="flex justify-center py-8">
          <LoadingSpinner />
        </div>
      )}

      <div className="grid grid-cols-12 gap-6 h-[calc(100vh-180px)]">
        <div className="col-span-3 bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm p-4 overflow-y-auto">
          <h2 className="text-lg font-semibold text-white mb-4">检测线列表</h2>
          <div className="space-y-3">
            {lanes.map((lane) => {
              const progress = getProgress(lane);
              return (
                <div
                  key={lane.id}
                  onClick={() => setSelectedLane(lane.id)}
                  className={`p-4 rounded-xl cursor-pointer transition-all ${
                    selectedLane === lane.id
                      ? 'bg-gov-accent border border-gov-glow'
                      : 'bg-gov border border-gov-light/30 hover:bg-gov-light/50'
                  }`}
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium text-white">{lane.name}</span>
                    <span className="text-xs text-gray-400">{progress}%</span>
                  </div>
                  <div className="w-full h-2 bg-gov-dark rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gov-glow rounded-full transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="col-span-9 bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm p-6 overflow-auto">
          {mergedSlots.length > 0 && (
            <div className="mb-4 flex gap-2">
              <span className="px-3 py-1 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 text-xs text-white">
                合并时段高亮
              </span>
            </div>
          )}
          
          <div className="relative min-w-[800px]">
            <div className="flex border-b border-gov-light/30 pb-2 mb-4">
              <div className="w-32 flex-shrink-0" />
              {hours.map((hour) => (
                <div key={hour} className="flex-1 text-center text-sm text-gray-400">
                  {hour.toString().padStart(2, '0')}:00
                </div>
              ))}
            </div>

            {lanes.length > 0 ? (
              lanes.map((lane) => (
                <div key={lane.id} className="flex items-center mb-4">
                  <div className="w-32 flex-shrink-0 pr-4">
                    <p className="text-sm font-medium text-white truncate">{lane.name}</p>
                    <p className="text-xs text-gray-400">{lane.code}</p>
                  </div>
                  <div className="flex-1 relative h-14 bg-gov/50 rounded-lg">
                    {[...mergedSlots, ...normalSlots]
                      .filter((s) => s.laneId === lane.id)
                      .map((slot) => (
                        <SlotBar
                          key={slot.id}
                          slot={slot}
                          onClick={() => handleSlotClick(slot)}
                          selected={selectedSlots.includes(slot.id)}
                        />
                      ))}
                  </div>
                </div>
              ))
            ) : (
              <Empty description="请先添加检测线" />
            )}
          </div>

          <div className="mt-8 flex gap-6 text-sm text-gray-400">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-blue-500" />
              <span>已排期</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-green-500" />
              <span>进行中</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-gray-500" />
              <span>已完成</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 border-2 border-dashed border-yellow-400" />
              <span>合并时段</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
