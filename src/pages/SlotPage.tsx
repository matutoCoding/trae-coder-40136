import { useEffect, useState } from 'react';
import { Merge, Split, X, RefreshCw } from 'lucide-react';
import { useSlotStore } from '@/stores/slotStore';
import { useLaneStore } from '@/stores/laneStore';
import { useAppStore } from '@/stores/appStore';
import SlotBar from '@/components/SlotBar';
import Empty from '@/components/Empty';
import { LoadingSpinner } from '@/components/Loading';
import { formatDate } from '@/utils/format';
import type { TimeSlot } from '@/types';

export default function SlotPage() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedLane, setSelectedLane] = useState<string>('');
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const { slots, availableSlots, fetchSlots, fetchAvailable, mergeSlots, splitSlot, cancelSlot, loading } = useSlotStore();
  const { lanes, fetchLanes } = useLaneStore();
  const { showNotification } = useAppStore();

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
      fetchSlots({ laneId: selectedLane, date: formatDate(selectedDate) });
      fetchAvailable(selectedLane, formatDate(selectedDate));
    }
  }, [selectedLane, selectedDate, fetchSlots, fetchAvailable]);

  const hours = Array.from({ length: 9 }, (_, i) => i + 9);
  const currentLane = lanes.find((l) => l.id === selectedLane);

  const handleSlotClick = (slot: TimeSlot) => {
    setSelectedSlots((prev) =>
      prev.includes(slot.id)
        ? prev.filter((id) => id !== slot.id)
        : [...prev, slot.id]
    );
  };

  const handleMerge = async () => {
    if (selectedSlots.length < 2) {
      showNotification('请选择至少2个时段进行合并', 'warning');
      return;
    }
    const success = await mergeSlots(selectedSlots);
    if (success) {
      showNotification('时段合并成功', 'success');
      setSelectedSlots([]);
      fetchSlots({ laneId: selectedLane, date: formatDate(selectedDate) });
    } else {
      showNotification('合并失败', 'error');
    }
  };

  const handleSplit = async () => {
    if (selectedSlots.length !== 1) {
      showNotification('请选择1个时段进行拆分', 'warning');
      return;
    }
    const slot = slots.find((s) => s.id === selectedSlots[0]);
    if (!slot?.isMerged) {
      showNotification('只能拆分合并的时段', 'warning');
      return;
    }
    const success = await splitSlot(selectedSlots[0]);
    if (success) {
      showNotification('时段拆分成功', 'success');
      setSelectedSlots([]);
      fetchSlots({ laneId: selectedLane, date: formatDate(selectedDate) });
    } else {
      showNotification('拆分失败', 'error');
    }
  };

  const handleCancel = async () => {
    if (selectedSlots.length !== 1) {
      showNotification('请选择1个时段进行取消', 'warning');
      return;
    }
    if (confirm('确定要取消该时段吗？')) {
      const success = await cancelSlot(selectedSlots[0], '手动取消');
      if (success) {
        showNotification('时段已取消', 'success');
        setSelectedSlots([]);
        fetchSlots({ laneId: selectedLane, date: formatDate(selectedDate) });
      } else {
        showNotification('取消失败', 'error');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gov-dark p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white">时段管理</h1>
        <div className="flex gap-3">
          <input
            type="date"
            value={formatDate(selectedDate).replace(/\//g, '-')}
            onChange={(e) => setSelectedDate(new Date(e.target.value))}
            className="px-4 py-2 rounded-lg bg-gov border border-gov-light/30 text-white"
          />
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
            onClick={() => {
              fetchSlots({ laneId: selectedLane, date: formatDate(selectedDate) });
              fetchAvailable(selectedLane, formatDate(selectedDate));
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gov-light/30 text-gray-300 hover:bg-gov-light/50 transition-colors"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            刷新
          </button>
        </div>
      </div>

      {loading && (
        <div className="flex justify-center py-8">
          <LoadingSpinner />
        </div>
      )}

      {selectedSlots.length > 0 && (
        <div className="mb-4 flex items-center gap-4 p-4 rounded-xl bg-gov-accent/20 border border-gov-glow/30">
          <span className="text-gov-glow">已选择 {selectedSlots.length} 个时段</span>
          <div className="flex gap-2">
            <button
              onClick={handleMerge}
              disabled={selectedSlots.length < 2}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 text-white hover:bg-purple-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Merge size={18} />
              合并
            </button>
            <button
              onClick={handleSplit}
              disabled={selectedSlots.length !== 1}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Split size={18} />
              拆分
            </button>
            <button
              onClick={handleCancel}
              disabled={selectedSlots.length !== 1}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <X size={18} />
              取消
            </button>
          </div>
        </div>
      )}

      <div className="bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm p-6">
        <div className="mb-4">
          <h3 className="text-lg font-medium text-white mb-2">
            {currentLane?.name} - 时段分布
          </h3>
          <p className="text-sm text-gray-400">
            空闲时段高亮显示，点击选择时段进行操作
          </p>
        </div>

        <div className="relative min-w-[900px]">
          <div className="flex border-b border-gov-light/30 pb-2 mb-4">
            <div className="w-24 flex-shrink-0" />
            {hours.map((hour) => (
              <div key={hour} className="flex-1 text-center text-sm text-gray-400">
                {hour.toString().padStart(2, '0')}:00
              </div>
            ))}
          </div>

          {lanes.length > 0 && currentLane ? (
            <div className="flex items-center mb-4">
              <div className="w-24 flex-shrink-0 pr-4">
                <p className="text-sm font-medium text-white">{currentLane.name}</p>
              </div>
              <div className="flex-1 relative h-16 bg-gov/50 rounded-lg overflow-hidden">
                {availableSlots.map((avail, idx) => {
                  const start = new Date(avail.startTime);
                  const end = new Date(avail.endTime);
                  const totalMinutes = (18 - 9) * 60;
                  const startMinutes = (start.getHours() - 9) * 60 + start.getMinutes();
                  const durationMinutes = (end.getTime() - start.getTime()) / 60000;
                  const leftPercent = (startMinutes / totalMinutes) * 100;
                  const widthPercent = (durationMinutes / totalMinutes) * 100;
                  return (
                    <div
                      key={`avail-${idx}`}
                      className="absolute top-1 bottom-1 bg-green-500/20 border border-dashed border-green-500/50 rounded-lg"
                      style={{
                        left: `${leftPercent}%`,
                        width: `${widthPercent}%`,
                      }}
                    />
                  );
                })}
                {slots.map((slot) => (
                  <SlotBar
                    key={slot.id}
                    slot={slot}
                    onClick={() => handleSlotClick(slot)}
                    selected={selectedSlots.includes(slot.id)}
                  />
                ))}
              </div>
            </div>
          ) : (
            <Empty description="请先添加检测线" />
          )}
        </div>

        <div className="mt-8 flex gap-6 text-sm text-gray-400">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-green-500/20 border border-dashed border-green-500/50" />
            <span>空闲时段</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-blue-500" />
            <span>已排期</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-green-500" />
            <span>进行中</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 border-2 border-dashed border-yellow-400" />
            <span>合并时段</span>
          </div>
        </div>
      </div>
    </div>
  );
}
