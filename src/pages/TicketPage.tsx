import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TicketPlus, CheckCircle } from 'lucide-react';
import { useQueueStore } from '@/stores/queueStore';
import { useAppStore } from '@/stores/appStore';
import { formatTicketNumber, formatDuration } from '@/utils/format';
import type { VehicleType, QueueTicket } from '@/types';

const provinces = ['京', '津', '沪', '渝', '冀', '豫', '云', '辽', '黑', '湘', '皖', '鲁', '新', '苏', '浙', '赣', '鄂', '桂', '甘', '晋', '蒙', '陕', '吉', '闽', '贵', '粤', '青', '藏', '川', '宁', '琼', '台', '港', '澳'];
const vehicleTypes: { value: VehicleType; label: string }[] = [
  { value: 'car', label: '小型汽车' },
  { value: 'truck', label: '大型汽车' },
  { value: 'motorcycle', label: '摩托车' },
  { value: 'bus', label: '客车' },
];

export default function TicketPage() {
  const navigate = useNavigate();
  const { createTicket } = useQueueStore();
  const { showNotification } = useAppStore();
  const [province, setProvince] = useState(provinces[0]);
  const [plateNumber, setPlateNumber] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleType>('car');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [createdTicket, setCreatedTicket] = useState<QueueTicket | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!plateNumber.trim()) {
      showNotification('请输入车牌号', 'warning');
      return;
    }
    setLoading(true);
    const fullPlate = province + plateNumber.toUpperCase();
    const ticket = await createTicket({
      plateNumber: fullPlate,
      vehicleType,
      ownerName: ownerName.trim() || undefined,
      phone: phone.trim() || undefined,
    });
    setLoading(false);
    if (ticket) {
      setCreatedTicket(ticket);
      showNotification('取号成功！', 'success');
    } else {
      showNotification('取号失败，请重试', 'error');
    }
  };

  const estimatedTime = createdTicket ? createdTicket.position * 15 : 0;

  if (createdTicket) {
    return (
      <div className="min-h-screen bg-gov-dark p-6 flex items-center justify-center">
        <div className="w-full max-w-md animate-fadeIn">
          <div className="bg-gov-light/30 rounded-2xl border border-gov-glow/30 backdrop-blur-sm p-8 text-center">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-green-500/20 flex items-center justify-center">
              <CheckCircle size={60} className="text-green-500 animate-pulse" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">取号成功</h2>
            <p className="text-gray-400 mb-8">您的号码已生成，请在休息区等待叫号</p>
            <div className="bg-gov rounded-xl p-6 mb-6">
              <p className="text-sm text-gray-400 mb-2">您的号码</p>
              <p className="text-6xl font-mono font-bold text-gov-glow mb-4">
                {formatTicketNumber(createdTicket.ticketNumber)}
              </p>
              <div className="text-left space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">车牌号</span>
                  <span className="text-white font-mono">{createdTicket.vehicle.plateNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">当前排队</span>
                  <span className="text-white">第 {createdTicket.position} 位</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">预计等待</span>
                  <span className="text-yellow-400">{formatDuration(estimatedTime)}</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => navigate('/')}
              className="w-full py-3 rounded-xl bg-gov-accent text-white font-medium hover:bg-gov-glow transition-colors"
            >
              返回大屏
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gov-dark p-6 flex items-center justify-center">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gov-accent/20 flex items-center justify-center">
            <TicketPlus size={32} className="text-gov-glow" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">车辆检测取号</h1>
          <p className="text-gray-400">请填写车辆信息获取排队号码</p>
        </div>

        <div className="bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm p-6 space-y-5">
          <div>
            <label className="block text-sm text-gray-400 mb-2">车牌省份</label>
            <select
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white focus:border-gov-glow focus:outline-none"
            >
              {provinces.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">车牌号码</label>
            <div className="flex gap-2">
              <div className="px-4 py-3 rounded-xl bg-gov-accent/20 border border-gov-glow/30 text-gov-glow font-mono font-bold text-lg">
                {province}
              </div>
              <input
                type="text"
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                placeholder="ABC123"
                maxLength={6}
                className="flex-1 px-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white font-mono text-lg focus:border-gov-glow focus:outline-none uppercase"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">车辆类型</label>
            <select
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value as VehicleType)}
              className="w-full px-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white focus:border-gov-glow focus:outline-none"
            >
              {vehicleTypes.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">车主姓名（可选）</label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="请输入车主姓名"
              className="w-full px-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white focus:border-gov-glow focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">联系电话（可选）</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="请输入联系电话"
              maxLength={11}
              className="w-full px-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white focus:border-gov-glow focus:outline-none"
            />
          </div>

          <button
            onClick={handleSubmit}
            disabled={loading || !plateNumber.trim()}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-gov-accent to-gov-glow text-white font-bold text-lg hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? '提交中...' : '立即取号'}
          </button>
        </div>
      </div>
    </div>
  );
}
