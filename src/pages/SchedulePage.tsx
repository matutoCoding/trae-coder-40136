import { useEffect, useState } from 'react';
import { CalendarPlus, RefreshCw, Check, X, Car, Clock, Wrench, ChevronDown } from 'lucide-react';
import { useSlotStore } from '@/stores/slotStore';
import { useLaneStore } from '@/stores/laneStore';
import { useQueueStore } from '@/stores/queueStore';
import { useAppStore } from '@/stores/appStore';
import { scheduleApi } from '@/api/schedule';
import SlotBar from '@/components/SlotBar';
import Empty from '@/components/Empty';
import Modal from '@/components/Modal';
import { LoadingSpinner } from '@/components/Loading';
import { formatDate, formatTime, formatTicketNumber } from '@/utils/format';
import type { TimeSlot, InspectionLane, QueueTicket, InspectionItem, AssignSlotRequest } from '@/types';

export default function SchedulePage() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const { slots, fetchSlots, loading } = useSlotStore();
  const { lanes, fetchLanes } = useLaneStore();
  const { tickets, fetchQueue, currentCalling, processingTickets, fetchCurrentCalling, fetchProcessing } = useQueueStore();
  const { showNotification } = useAppStore();

  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignFormData, setAssignFormData] = useState<{
    ticketId: string;
    laneId: string;
    itemIds: string[];
    startTime: string;
  }>({
    ticketId: '',
    laneId: '',
    itemIds: [],
    startTime: '',
  });
  const [assignLoading, setAssignLoading] = useState(false);
  const [formStep, setFormStep] = useState(1);

  useEffect(() => {
    fetchLanes();
    fetchQueue();
    fetchCurrentCalling();
    fetchProcessing();
  }, [fetchLanes, fetchQueue, fetchCurrentCalling, fetchProcessing]);

  useEffect(() => {
    fetchSlots({
      date: formatDate(selectedDate),
    });
  }, [selectedDate, fetchSlots]);

  const hours = Array.from({ length: 9 }, (_, i) => i + 9);
  const mergedSlots = slots.filter((s) => s.isMerged);
  const normalSlots = slots.filter((s) => !s.isMerged);

  const allTickets = [...tickets, ...currentCalling, ...processingTickets];
  const selectedLane = lanes.find((l) => l.id === assignFormData.laneId);
  const selectedTicket = allTickets.find((t) => t.id === assignFormData.ticketId);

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

  const getTotalDuration = () => {
    if (!selectedLane) return 0;
    return selectedLane.items
      .filter((i) => assignFormData.itemIds.includes(i.id))
      .reduce((sum, i) => sum + i.duration, 0);
  };

  const handleOpenAssignModal = () => {
    setFormStep(1);
    setAssignFormData({
      ticketId: '',
      laneId: lanes.length > 0 ? lanes[0].id : '',
      itemIds: [],
      startTime: new Date(Date.now() + 30 * 60000).toISOString().slice(0, 16),
    });
    setIsAssignModalOpen(true);
  };

  const handleItemToggle = (itemId: string) => {
    setAssignFormData((prev) => ({
      ...prev,
      itemIds: prev.itemIds.includes(itemId)
        ? prev.itemIds.filter((id) => id !== itemId)
        : [...prev.itemIds, itemId],
    }));
  };

  const handleSelectAllItems = () => {
    if (!selectedLane) return;
    const allIds = selectedLane.items.map((i) => i.id);
    const allSelected = allIds.every((id) => assignFormData.itemIds.includes(id));
    setAssignFormData((prev) => ({
      ...prev,
      itemIds: allSelected ? [] : allIds,
    }));
  };

  const handleAssignSubmit = async () => {
    if (!assignFormData.ticketId) {
      showNotification('请选择车辆', 'warning');
      setFormStep(1);
      return;
    }
    if (!assignFormData.laneId) {
      showNotification('请选择检测线', 'warning');
      setFormStep(2);
      return;
    }
    if (assignFormData.itemIds.length === 0) {
      showNotification('请至少选择一个检测项', 'warning');
      setFormStep(2);
      return;
    }
    if (!assignFormData.startTime) {
      showNotification('请选择开始时间', 'warning');
      return;
    }

    setAssignLoading(true);
    try {
      const requestData: AssignSlotRequest = {
        ticketId: assignFormData.ticketId,
        laneId: assignFormData.laneId,
        itemIds: assignFormData.itemIds,
        startTime: new Date(assignFormData.startTime).toISOString(),
      };

      const res = await scheduleApi.assignSlots(requestData);
      if (res.success && res.data) {
        const mergedCount = res.data.filter((s) => s.isMerged).length;
        showNotification(
          `排期创建成功！共 ${res.data.length} 个时段${mergedCount > 0 ? `，已自动合并 ${mergedCount} 段连续占用` : ''}`,
          'success'
        );
        setIsAssignModalOpen(false);
        fetchSlots({ date: formatDate(selectedDate) });
      } else {
        showNotification(res.error || '排期创建失败，可能存在时间冲突', 'error');
      }
    } catch (err) {
      showNotification('网络错误，请重试', 'error');
    } finally {
      setAssignLoading(false);
    }
  };

  const formatStartTimeDisplay = () => {
    if (!assignFormData.startTime) return '-';
    const start = new Date(assignFormData.startTime);
    const end = new Date(start.getTime() + getTotalDuration() * 60000);
    return `${formatTime(start)} - ${formatTime(end)}`;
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
          <button
            onClick={() => fetchSlots({ date: formatDate(selectedDate) })}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gov-light/30 text-gray-300 hover:bg-gov-light/50 transition-colors"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            刷新
          </button>
          <button
            onClick={handleOpenAssignModal}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gov-accent text-white hover:bg-gov-glow transition-colors"
          >
            <CalendarPlus size={18} />
            创建排期
          </button>
        </div>
      </div>

      {loading && (
        <div className="flex justify-center py-8">
          <LoadingSpinner />
        </div>
      )}

      <div className="grid grid-cols-12 gap-6 h-[calc(100vh-180px)]">
        <div className="col-span-3 bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm p-4 overflow-y-auto">
          <h2 className="text-lg font-semibold text-white mb-4">检测线进度</h2>
          <div className="space-y-3">
            {lanes.map((lane) => {
              const progress = getProgress(lane);
              const laneSlots = slots.filter((s) => s.laneId === lane.id);
              const mergedCount = laneSlots.filter((s) => s.isMerged).length;
              return (
                <div
                  key={lane.id}
                  className="p-4 rounded-xl bg-gov border border-gov-light/30"
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium text-white">{lane.name}</span>
                    <span className="text-xs text-gray-400">{progress}%</span>
                  </div>
                  <div className="w-full h-2 bg-gov-dark rounded-full overflow-hidden mb-2">
                    <div
                      className="h-full bg-gov-glow rounded-full transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>时段: {laneSlots.length}</span>
                    {mergedCount > 0 && (
                      <span className="text-purple-400">合并: {mergedCount}</span>
                    )}
                    <span>检测项: {lane.items.length}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {selectedSlots.length > 0 && (
            <div className="mt-6 p-4 rounded-xl bg-gov-accent/10 border border-gov-accent/30">
              <h3 className="text-sm font-semibold text-gov-glow mb-2">已选中时段</h3>
              <p className="text-xs text-gray-300 mb-3">{selectedSlots.length} 个时段被选中</p>
              <button
                onClick={() => setSelectedSlots([])}
                className="w-full py-2 rounded-lg bg-gov-light/30 text-gray-300 text-xs hover:bg-gov-light/50"
              >
                清除选择
              </button>
            </div>
          )}
        </div>

        <div className="col-span-9 bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm p-6 overflow-auto">
          {mergedSlots.length > 0 && (
            <div className="mb-4 flex gap-2 flex-wrap">
              <span className="px-3 py-1 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 text-xs text-white">
                合并时段高亮（{mergedSlots.length}段）
              </span>
              <span className="px-3 py-1 rounded-full bg-gov-accent/20 text-xs text-gov-glow">
                总时段: {slots.length}
              </span>
            </div>
          )}
          
          <div className="relative min-w-[800px]">
            <div className="flex border-b border-gov-light/30 pb-2 mb-4 sticky top-0 bg-gov-dark/80 backdrop-blur-sm z-10">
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

          <div className="mt-8 flex gap-6 text-sm text-gray-400 flex-wrap">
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
              <span>合并时段（同一车辆连续检测）</span>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={isAssignModalOpen}
        onClose={() => !assignLoading && setIsAssignModalOpen(false)}
        title="创建检测排期"
        onConfirm={handleAssignSubmit}
        confirmText="确认创建排期"
        loading={assignLoading}
      >
        <div className="space-y-6">
          <div className="flex gap-2 mb-4">
            {[1, 2, 3].map((step) => (
              <div
                key={step}
                className={`flex-1 py-2 px-3 rounded-lg text-center text-sm transition-colors ${
                  formStep >= step
                    ? 'bg-gov-accent text-white'
                    : 'bg-gov text-gray-400'
                }`}
              >
                {step === 1 && '选择车辆'}
                {step === 2 && '选择检测项'}
                {step === 3 && '确认时间'}
              </div>
            ))}
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">
              <span className="text-red-400">*</span> 选择排队车辆
            </label>
            <div className="relative">
              <Car size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <select
                value={assignFormData.ticketId}
                onChange={(e) => {
                  setAssignFormData({ ...assignFormData, ticketId: e.target.value });
                  if (e.target.value) setFormStep(Math.max(formStep, 2));
                }}
                className="w-full pl-10 pr-10 py-3 rounded-xl bg-gov border border-gov-light/30 text-white focus:border-gov-glow focus:outline-none appearance-none cursor-pointer"
              >
                <option value="">请选择车辆（排队号码 + 车牌号）</option>
                {allTickets.length === 0 && (
                  <option value="" disabled>暂无排队车辆，请先取号</option>
                )}
                {allTickets.map((ticket) => (
                  <option key={ticket.id} value={ticket.id}>
                    【{formatTicketNumber(ticket.ticketNumber)}】{ticket.vehicle?.plateNumber || '未知车牌'} - {ticket.vehicle?.ownerName || '未登记车主'}
                  </option>
                ))}
              </select>
              <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
            {selectedTicket && (
              <div className="mt-2 p-3 rounded-lg bg-gov-accent/10 border border-gov-accent/30">
                <p className="text-sm text-gov-glow">
                  已选: {formatTicketNumber(selectedTicket.ticketNumber)} - {selectedTicket.vehicle?.plateNumber}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  车辆类型: {selectedTicket.vehicle?.vehicleType} | 排队状态: {selectedTicket.status} | 连续过号: {selectedTicket.consecutiveMissed}次
                </p>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">
              <span className="text-red-400">*</span> 选择检测线
            </label>
            <div className="relative">
              <Wrench size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <select
                value={assignFormData.laneId}
                onChange={(e) => {
                  setAssignFormData({ ...assignFormData, laneId: e.target.value, itemIds: [] });
                  if (e.target.value) setFormStep(Math.max(formStep, 2));
                }}
                className="w-full pl-10 pr-10 py-3 rounded-xl bg-gov border border-gov-light/30 text-white focus:border-gov-glow focus:outline-none appearance-none cursor-pointer"
              >
                <option value="">请选择检测线</option>
                {lanes.map((lane) => (
                  <option key={lane.id} value={lane.id} disabled={lane.status !== 'active'}>
                    {lane.name} ({lane.code}) - {lane.status === 'active' ? '运行中' : lane.status === 'maintenance' ? '维护中' : '停用'}
                    {lane.items.length > 0 ? ` | ${lane.items.length}项检测` : ' | 未配置检测项'}
                  </option>
                ))}
              </select>
              <ChevronDown size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
          </div>

          {selectedLane && (
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm text-gray-400">
                  <span className="text-red-400">*</span> 选择检测项 {selectedLane && `(${selectedLane.name}下共${selectedLane.items.length}项)`}
                </label>
                {selectedLane.items.length > 0 && (
                  <button
                    type="button"
                    onClick={handleSelectAllItems}
                    className="text-xs text-gov-glow hover:underline"
                  >
                    {selectedLane.items.every((i) => assignFormData.itemIds.includes(i.id)) ? '取消全选' : '全选'}
                  </button>
                )}
              </div>
              {selectedLane.items.length > 0 ? (
                <div className="space-y-2 max-h-56 overflow-y-auto p-2 rounded-xl bg-gov/50 border border-gov-light/20">
                  {selectedLane.items.map((item: InspectionItem) => {
                    const isChecked = assignFormData.itemIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleItemToggle(item.id)}
                        className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all ${
                          isChecked
                            ? 'bg-gov-accent/30 border border-gov-glow'
                            : 'bg-gov border border-gov-light/20 hover:border-gov-light/40'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${
                              isChecked ? 'bg-gov-glow' : 'bg-gov-light/30 border border-gov-light/50'
                            }`}
                          >
                            {isChecked && <Check size={14} className="text-white" />}
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="w-10 h-10 rounded-lg bg-gov-accent/20 text-gov-glow font-mono font-bold text-sm flex items-center justify-center">
                              {item.code}
                            </span>
                            <div>
                              <p className={`font-medium ${isChecked ? 'text-white' : 'text-gray-300'}`}>
                                {item.name}
                              </p>
                              <p className="text-xs text-gray-500">编码: {item.code}</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 text-gov-glow font-mono text-sm">
                          <Clock size={14} />
                          {item.duration}分钟
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-center">
                  <p className="text-sm text-red-400">该检测线尚未配置检测项</p>
                  <p className="text-xs text-gray-400 mt-1">请先去「检测线管理」页面配置检测项</p>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm text-gray-400 mb-2">
              <span className="text-red-400">*</span> 开始时间
            </label>
            <div className="relative">
              <Clock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="datetime-local"
                value={assignFormData.startTime}
                onChange={(e) => {
                  setAssignFormData({ ...assignFormData, startTime: e.target.value });
                  if (e.target.value) setFormStep(3);
                }}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white focus:border-gov-glow focus:outline-none"
              />
            </div>
          </div>

          {assignFormData.itemIds.length > 0 && assignFormData.startTime && (
            <div className="p-5 rounded-xl bg-gradient-to-r from-gov-accent/20 to-purple-500/20 border border-gov-glow/40">
              <h4 className="text-sm font-semibold text-gov-glow mb-3 flex items-center gap-2">
                <Check size={16} />
                排期预览
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">车辆</span>
                  <span className="text-white font-medium">
                    {selectedTicket ? `${formatTicketNumber(selectedTicket.ticketNumber)} - ${selectedTicket.vehicle?.plateNumber}` : '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">检测线</span>
                  <span className="text-white font-medium">{selectedLane?.name || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">检测项数量</span>
                  <span className="text-white font-medium">{assignFormData.itemIds.length} 项</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">预计总时长</span>
                  <span className="text-gov-glow font-bold text-lg font-mono">
                    {getTotalDuration()} 分钟
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">时间区间</span>
                  <span className="text-white font-mono">{formatStartTimeDisplay()}</span>
                </div>
                {assignFormData.itemIds.length >= 2 && (
                  <div className="mt-2 pt-2 border-t border-gov-light/30 flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-purple-500/30 text-purple-300 text-xs">
                      自动合并
                    </span>
                    <span className="text-xs text-gray-400">连续检测项将合并为整段占用显示</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
