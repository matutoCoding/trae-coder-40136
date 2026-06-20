import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from 'recharts';
import { Clock, Users, CheckCircle, XCircle, Timer, TrendingUp } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { LoadingSpinner } from '@/components/Loading';
import { formatDuration } from '@/utils/format';

const weeklyData = [
  { date: '周一', count: 45 },
  { date: '周二', count: 52 },
  { date: '周三', count: 48 },
  { date: '周四', count: 61 },
  { date: '周五', count: 55 },
  { date: '周六', count: 38 },
  { date: '周日', count: 25 },
];

const laneData = [
  { name: '1号线', completed: 15 },
  { name: '2号线', completed: 18 },
  { name: '3号线', completed: 12 },
  { name: '4号线', completed: 20 },
];

const resultData = [
  { name: '合格', value: 85, color: '#22c55e' },
  { name: '不合格', value: 10, color: '#ef4444' },
  { name: '待检测', value: 5, color: '#eab308' },
];

const detailData = [
  { time: '09:00', waiting: 8, processing: 3, completed: 2 },
  { time: '10:00', waiting: 12, processing: 4, completed: 5 },
  { time: '11:00', waiting: 10, processing: 4, completed: 8 },
  { time: '14:00', waiting: 15, processing: 4, completed: 10 },
  { time: '15:00', waiting: 9, processing: 3, completed: 15 },
  { time: '16:00', waiting: 5, processing: 2, completed: 18 },
];

const statCards = [
  { icon: Clock, label: '今日等待', value: 15, color: 'text-yellow-500', bg: 'bg-yellow-500/20' },
  { icon: Users, label: '今日检测中', value: 4, color: 'text-blue-500', bg: 'bg-blue-500/20' },
  { icon: CheckCircle, label: '今日完成', value: 48, color: 'text-green-500', bg: 'bg-green-500/20' },
  { icon: XCircle, label: '今日过号', value: 3, color: 'text-red-500', bg: 'bg-red-500/20' },
  { icon: Timer, label: '平均等待时间', value: formatDuration(25), color: 'text-purple-500', bg: 'bg-purple-500/20' },
  { icon: TrendingUp, label: '通过率', value: '91.5%', color: 'text-gov-glow', bg: 'bg-gov-accent/20' },
];

export default function StatsPage() {
  const [loading, setLoading] = useState(true);
  const { showNotification } = useAppStore();

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-gov-dark p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white">统计报表</h1>
        <button
          onClick={() => showNotification('数据已刷新', 'success')}
          className="px-4 py-2 rounded-lg bg-gov-light/30 text-gray-300 hover:bg-gov-light/50 transition-colors"
        >
          导出报表
        </button>
      </div>

      {loading && (
        <div className="flex justify-center py-8">
          <LoadingSpinner />
        </div>
      )}

      <div className="grid grid-cols-6 gap-4 mb-6">
        {statCards.map((card, i) => (
          <div key={i} className="bg-gov-light/30 rounded-xl border border-gov-light/30 backdrop-blur-sm p-5">
            <div className={`w-10 h-10 rounded-lg ${card.bg} flex items-center justify-center mb-3`}>
              <card.icon size={20} className={card.color} />
            </div>
            <p className="text-gray-400 text-sm mb-1">{card.label}</p>
            <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-6 mb-6">
        <div className="col-span-8 bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm p-6">
          <h3 className="text-lg font-semibold text-white mb-4">最近7天检测量</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" />
                <XAxis dataKey="date" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f2744', border: '1px solid #1e3a5f', borderRadius: '8px' }}
                  labelStyle={{ color: '#fff' }}
                />
                <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} dot={{ fill: '#3b82f6' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="col-span-4 bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm p-6">
          <h3 className="text-lg font-semibold text-white mb-4">检测结果分布</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={resultData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {resultData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f2744', border: '1px solid #1e3a5f', borderRadius: '8px' }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6 mb-6">
        <div className="col-span-6 bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm p-6">
          <h3 className="text-lg font-semibold text-white mb-4">各检测线今日完成量</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={laneData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" />
                <XAxis dataKey="name" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f2744', border: '1px solid #1e3a5f', borderRadius: '8px' }}
                />
                <Bar dataKey="completed" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="col-span-6 bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm p-6 overflow-hidden">
          <h3 className="text-lg font-semibold text-white mb-4">详细统计</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gov-light/30">
                  <th className="px-4 py-3 text-left text-gray-400">时间</th>
                  <th className="px-4 py-3 text-left text-gray-400">等待</th>
                  <th className="px-4 py-3 text-left text-gray-400">检测中</th>
                  <th className="px-4 py-3 text-left text-gray-400">已完成</th>
                </tr>
              </thead>
              <tbody>
                {detailData.map((row, i) => (
                  <tr key={i} className="border-b border-gov-light/20">
                    <td className="px-4 py-3 text-gray-300">{row.time}</td>
                    <td className="px-4 py-3 text-yellow-500 font-medium">{row.waiting}</td>
                    <td className="px-4 py-3 text-blue-500 font-medium">{row.processing}</td>
                    <td className="px-4 py-3 text-green-500 font-medium">{row.completed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
