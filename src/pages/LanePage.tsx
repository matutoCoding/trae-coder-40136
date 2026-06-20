import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Settings, RefreshCw } from 'lucide-react';
import { useLaneStore } from '@/stores/laneStore';
import { useAppStore } from '@/stores/appStore';
import LaneCard from '@/components/LaneCard';
import Modal from '@/components/Modal';
import Empty from '@/components/Empty';
import { LoadingSpinner } from '@/components/Loading';
import type { CreateLaneRequest, LaneType, InspectionLane } from '@/types';

const laneTypes: { value: LaneType; label: string }[] = [
  { value: 'comprehensive', label: '综合检测' },
  { value: 'safety', label: '安全检测' },
  { value: 'emission', label: '尾气检测' },
];

export default function LanePage() {
  const { lanes, fetchLanes, createLane, updateLane, deleteLane, loading } = useLaneStore();
  const { showNotification } = useAppStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLane, setEditingLane] = useState<InspectionLane | null>(null);
  const [formData, setFormData] = useState<CreateLaneRequest>({
    name: '',
    code: '',
    type: 'comprehensive',
    status: 'active',
  });

  useEffect(() => {
    fetchLanes();
  }, [fetchLanes]);

  const handleOpenModal = (lane?: InspectionLane) => {
    if (lane) {
      setEditingLane(lane);
      setFormData({
        name: lane.name,
        code: lane.code,
        type: lane.type,
        status: lane.status,
      });
    } else {
      setEditingLane(null);
      setFormData({ name: '', code: '', type: 'comprehensive', status: 'active' });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.name.trim() || !formData.code.trim()) {
      showNotification('请填写完整信息', 'warning');
      return;
    }
    let success: boolean;
    if (editingLane) {
      success = await updateLane(editingLane.id, formData);
      if (success) showNotification('检测线更新成功', 'success');
    } else {
      const lane = await createLane(formData);
      success = !!lane;
      if (success) showNotification('检测线创建成功', 'success');
    }
    if (success) {
      setIsModalOpen(false);
      fetchLanes();
    } else {
      showNotification('操作失败，请重试', 'error');
    }
  };

  const handleDelete = async (lane: InspectionLane) => {
    if (confirm(`确定要删除检测线 "${lane.name}" 吗？`)) {
      const success = await deleteLane(lane.id);
      if (success) {
        showNotification('检测线已删除', 'success');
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
            onClick={() => handleOpenModal()}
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {lanes.length > 0 ? (
          lanes.map((lane) => (
            <div key={lane.id} className="group relative">
              <LaneCard lane={lane} />
              <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                <button
                  onClick={() => handleOpenModal(lane)}
                  className="p-2 rounded-lg bg-gov-light/80 text-gray-300 hover:bg-gov-accent hover:text-white transition-colors"
                  title="编辑"
                >
                  <Edit2 size={16} />
                </button>
                <button
                  onClick={() => handleDelete(lane)}
                  className="p-2 rounded-lg bg-gov-light/80 text-gray-300 hover:bg-red-500 hover:text-white transition-colors"
                  title="删除"
                >
                  <Trash2 size={16} />
                </button>
                <button
                  className="p-2 rounded-lg bg-gov-light/80 text-gray-300 hover:bg-gov-accent hover:text-white transition-colors"
                  title="配置检测项"
                >
                  <Settings size={16} />
                </button>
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
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingLane ? '编辑检测线' : '新增检测线'}
        onConfirm={handleSubmit}
        confirmText={editingLane ? '保存' : '创建'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-2">检测线名称</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="例如：1号综合检测线"
              className="w-full px-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white focus:border-gov-glow focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">检测线编码</label>
            <input
              type="text"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
              placeholder="例如：LANE-001"
              className="w-full px-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white font-mono focus:border-gov-glow focus:outline-none uppercase"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">检测类型</label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as LaneType })}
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
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' | 'maintenance' })}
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
    </div>
  );
}
