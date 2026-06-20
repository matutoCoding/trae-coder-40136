import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Settings, RefreshCw, X, Clock, Save } from 'lucide-react';
import { useLaneStore } from '@/stores/laneStore';
import { useAppStore } from '@/stores/appStore';
import LaneCard from '@/components/LaneCard';
import Modal from '@/components/Modal';
import Empty from '@/components/Empty';
import { LoadingSpinner } from '@/components/Loading';
import type { CreateLaneRequest, LaneType, InspectionLane, InspectionItem, CreateItemRequest } from '@/types';

const laneTypes: { value: LaneType; label: string }[] = [
  { value: 'comprehensive', label: '综合检测' },
  { value: 'safety', label: '安全检测' },
  { value: 'emission', label: '尾气检测' },
];

const statusLabels: Record<string, string> = {
  active: '运行中',
  inactive: '停用',
  maintenance: '维护中',
};

export default function LanePage() {
  const { lanes, fetchLanes, createLane, updateLane, deleteLane, addItem, updateItem, deleteItem, loading } = useLaneStore();
  const { showNotification } = useAppStore();
  
  const [isLaneModalOpen, setIsLaneModalOpen] = useState(false);
  const [editingLane, setEditingLane] = useState<InspectionLane | null>(null);
  const [laneFormData, setLaneFormData] = useState<CreateLaneRequest>({
    name: '',
    code: '',
    type: 'comprehensive',
    status: 'active',
  });

  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [itemConfigLane, setItemConfigLane] = useState<InspectionLane | null>(null);
  const [editingItem, setEditingItem] = useState<InspectionItem | null>(null);
  const [itemFormData, setItemFormData] = useState<CreateItemRequest>({
    name: '',
    code: '',
    duration: 10,
  });
  const [itemModalLoading, setItemModalLoading] = useState(false);

  useEffect(() => {
    fetchLanes();
  }, [fetchLanes]);

  const handleOpenLaneModal = (lane?: InspectionLane) => {
    if (lane) {
      setEditingLane(lane);
      setLaneFormData({
        name: lane.name,
        code: lane.code,
        type: lane.type,
        status: lane.status,
      });
    } else {
      setEditingLane(null);
      setLaneFormData({ name: '', code: '', type: 'comprehensive', status: 'active' });
    }
    setIsLaneModalOpen(true);
  };

  const handleLaneSubmit = async () => {
    if (!laneFormData.name.trim() || !laneFormData.code.trim()) {
      showNotification('请填写完整信息', 'warning');
      return;
    }
    let success: boolean;
    if (editingLane) {
      success = await updateLane(editingLane.id, laneFormData);
      if (success) showNotification('检测线更新成功', 'success');
    } else {
      const lane = await createLane(laneFormData);
      success = !!lane;
      if (success) showNotification('检测线创建成功', 'success');
    }
    if (success) {
      setIsLaneModalOpen(false);
      fetchLanes();
    } else {
      showNotification('操作失败，请重试', 'error');
    }
  };

  const handleDeleteLane = async (lane: InspectionLane) => {
    if (confirm(`确定要删除检测线 "${lane.name}" 吗？该检测线下的所有检测项也会被删除。`)) {
      const success = await deleteLane(lane.id);
      if (success) {
        showNotification('检测线已删除', 'success');
        fetchLanes();
      } else {
        showNotification('删除失败', 'error');
      }
    }
  };

  const handleOpenItemModal = (lane: InspectionLane, item?: InspectionItem) => {
    setItemConfigLane(lane);
    if (item) {
      setEditingItem(item);
      setItemFormData({
        name: item.name,
        code: item.code,
        duration: item.duration,
      });
    } else {
      setEditingItem(null);
      setItemFormData({ name: '', code: '', duration: 10 });
    }
    setIsItemModalOpen(true);
  };

  const handleItemSubmit = async () => {
    if (!itemConfigLane) return;
    if (!itemFormData.name.trim() || !itemFormData.code.trim() || itemFormData.duration <= 0) {
      showNotification('请填写完整的检测项信息（时长需大于0）', 'warning');
      return;
    }
    setItemModalLoading(true);
    let success: boolean;
    if (editingItem) {
      success = await updateItem(editingItem.id, itemFormData);
      if (success) showNotification('检测项更新成功', 'success');
    } else {
      success = await addItem(itemConfigLane.id, itemFormData);
      if (success) showNotification('检测项添加成功', 'success');
    }
    if (success) {
      setIsItemModalOpen(false);
      setEditingItem(null);
      fetchLanes();
    } else {
      showNotification('操作失败，编码可能重复', 'error');
    }
    setItemModalLoading(false);
  };

  const handleDeleteItem = async (lane: InspectionLane, item: InspectionItem) => {
    if (confirm(`确定要删除检测项 "${item.name}" 吗？`)) {
      const success = await deleteItem(item.id);
      if (success) {
        showNotification('检测项已删除', 'success');
        fetchLanes();
      } else {
        showNotification('删除失败', 'error');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gov-dark p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white">检测线管理</h1>
        <div className="flex gap-3">
          <button
            onClick={fetchLanes}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gov-light/30 text-gray-300 hover:bg-gov-light/50 transition-colors"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            刷新
          </button>
          <button
            onClick={() => handleOpenLaneModal()}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gov-accent text-white hover:bg-gov-glow transition-colors"
          >
            <Plus size={18} />
            新增检测线
          </button>
        </div>
      </div>

      {loading && (
        <div className="flex justify-center py-8">
          <LoadingSpinner />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-6">
        {lanes.length > 0 ? (
          lanes.map((lane) => (
            <div key={lane.id} className="bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm overflow-hidden">
              <div className="p-5 border-b border-gov-light/30">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <LaneCard lane={lane} />
                  </div>
                  <div className="flex gap-2 ml-4 flex-shrink-0">
                    <button
                      onClick={() => handleOpenLaneModal(lane)}
                      className="p-2 rounded-lg bg-gov-light/80 text-gray-300 hover:bg-gov-accent hover:text-white transition-colors"
                      title="编辑检测线"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleOpenItemModal(lane)}
                      className="p-2 rounded-lg bg-gov-accent/80 text-white hover:bg-gov-glow transition-colors"
                      title="配置检测项"
                    >
                      <Settings size={16} />
                    </button>
                    <button
                      onClick={() => handleDeleteLane(lane)}
                      className="p-2 rounded-lg bg-gov-light/80 text-gray-300 hover:bg-red-500 hover:text-white transition-colors"
                      title="删除检测线"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-sm font-semibold text-gray-300 flex items-center gap-2">
                    <Clock size={14} />
                    检测项列表 ({lane.items.length})
                  </h3>
                  <button
                    onClick={() => handleOpenItemModal(lane)}
                    className="flex items-center gap-1 px-3 py-1 rounded-lg bg-gov-accent/20 text-gov-glow text-xs hover:bg-gov-accent/30 transition-colors"
                  >
                    <Plus size={14} />
                    添加检测项
                  </button>
                </div>
                {lane.items.length > 0 ? (
                  <div className="space-y-2">
                    {lane.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-3 rounded-xl bg-gov border border-gov-light/20 hover:border-gov-light/40 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gov-accent/20 text-gov-glow font-mono font-bold text-sm">
                            {item.code}
                          </div>
                          <div>
                            <p className="text-white font-medium">{item.name}</p>
                            <p className="text-xs text-gray-400 mt-0.5">编码: {item.code}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <span className="text-2xl font-mono font-bold text-gov-glow">
                              {item.duration}
                            </span>
                            <span className="text-xs text-gray-400 ml-1">分钟</span>
                          </div>
                          <div className="flex gap-1">
                            <button
                              onClick={() => handleOpenItemModal(lane, item)}
                              className="p-2 rounded-lg hover:bg-gov-light/50 text-gray-400 hover:text-white transition-colors"
                              title="编辑"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteItem(lane, item)}
                              className="p-2 rounded-lg hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-colors"
                              title="删除"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center text-gray-500 text-sm">
                    暂无检测项，点击右上角"添加检测项"配置
                  </div>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full">
            <Empty description="暂无检测线，点击右上角按钮添加" />
          </div>
        )}
      </div>

      <Modal
        isOpen={isLaneModalOpen}
        onClose={() => setIsLaneModalOpen(false)}
        title={editingLane ? '编辑检测线' : '新增检测线'}
        onConfirm={handleLaneSubmit}
        confirmText={editingLane ? '保存' : '创建'}
      >
        <div className="space-y-5">
          <div>
            <label className="block text-sm text-gray-400 mb-2">检测线名称</label>
            <input
              type="text"
              value={laneFormData.name}
              onChange={(e) => setLaneFormData({ ...laneFormData, name: e.target.value })}
              placeholder="例如：1号综合检测线"
              className="w-full px-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white focus:border-gov-glow focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">检测线编码</label>
            <input
              type="text"
              value={laneFormData.code}
              onChange={(e) => setLaneFormData({ ...laneFormData, code: e.target.value.toUpperCase() })}
              placeholder="例如：L001"
              className="w-full px-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white font-mono focus:border-gov-glow focus:outline-none uppercase"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">检测类型</label>
            <select
              value={laneFormData.type}
              onChange={(e) => setLaneFormData({ ...laneFormData, type: e.target.value as LaneType })}
              className="w-full px-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white focus:border-gov-glow focus:outline-none"
            >
              {laneTypes.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
          {editingLane && (
            <div>
              <label className="block text-sm text-gray-400 mb-2">状态</label>
              <select
                value={laneFormData.status}
                onChange={(e) => setLaneFormData({ ...laneFormData, status: e.target.value as 'active' | 'inactive' | 'maintenance' })}
                className="w-full px-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white focus:border-gov-glow focus:outline-none"
              >
                <option value="active">运行中</option>
                <option value="inactive">停用</option>
                <option value="maintenance">维护中</option>
              </select>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        isOpen={isItemModalOpen}
        onClose={() => { setIsItemModalOpen(false); setEditingItem(null); }}
        title={itemConfigLane ? `${editingItem ? '编辑' : '新增'}检测项 - ${itemConfigLane.name}` : '检测项配置'}
        onConfirm={handleItemSubmit}
        confirmText={editingItem ? '保存' : '添加'}
        loading={itemModalLoading}
      >
        <div className="space-y-5">
          <div>
            <label className="block text-sm text-gray-400 mb-2">检测项名称 <span className="text-red-400">*</span></label>
            <input
              type="text"
              value={itemFormData.name}
              onChange={(e) => setItemFormData({ ...itemFormData, name: e.target.value })}
              placeholder="例如：外观检测、制动检测、尾气检测"
              className="w-full px-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white focus:border-gov-glow focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-2">检测项编码 <span className="text-red-400">*</span></label>
              <input
                type="text"
                value={itemFormData.code}
                onChange={(e) => setItemFormData({ ...itemFormData, code: e.target.value.toUpperCase() })}
                placeholder="例如：VIS、BRK、EMI"
                className="w-full px-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white font-mono focus:border-gov-glow focus:outline-none uppercase"
              />
              <p className="text-xs text-gray-500 mt-1">同一检测线下编码不能重复</p>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">检测时长（分钟） <span className="text-red-400">*</span></label>
              <div className="relative">
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={itemFormData.duration}
                  onChange={(e) => setItemFormData({ ...itemFormData, duration: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-3 pr-12 rounded-xl bg-gov border border-gov-light/30 text-white font-mono text-xl focus:border-gov-glow focus:outline-none"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">分钟</span>
              </div>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-gov-accent/10 border border-gov-accent/30">
            <p className="text-xs text-gov-glow">
              💡 提示：配置完成后，保存的检测项可以在「排期日历」页面被选择并分配给车辆进行检测。同一辆车被分配多个连续检测项时，系统会自动合并为整段占用显示。
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
