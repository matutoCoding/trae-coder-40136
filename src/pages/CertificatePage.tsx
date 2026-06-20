import { useState, useEffect } from 'react';
import { Check, X, Printer, FileCheck, RefreshCw } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import Modal from '@/components/Modal';
import Empty from '@/components/Empty';
import { LoadingSpinner } from '@/components/Loading';
import { formatDateTime, formatTicketNumber, statusLabel, statusColor } from '@/utils/format';
import type { InspectionRecord, InspectionResult } from '@/types';

const mockPending: InspectionRecord[] = [
  {
    id: '1',
    ticketId: 't1',
    vehicleId: 'v1',
    laneId: 'l1',
    result: 'pending',
    inspector: '系统',
    inspectionDate: new Date(),
  },
];

const mockIssued: InspectionRecord[] = [
  {
    id: '2',
    ticketId: 't2',
    vehicleId: 'v2',
    laneId: 'l1',
    result: 'pass',
    inspector: '张三',
    inspectionDate: new Date(),
    certificateNumber: 'HZ2024010001',
    certificateIssuedAt: new Date(),
  },
];

export default function CertificatePage() {
  const [activeTab, setActiveTab] = useState<'pending' | 'issued'>('pending');
  const [selectedRecord, setSelectedRecord] = useState<InspectionRecord | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [certificateNumber, setCertificateNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [result, setResult] = useState<InspectionResult>('pass');
  const [loading, setLoading] = useState(false);
  const { showNotification } = useAppStore();

  const pendingRecords = mockPending.filter((r) => r.result === 'pending');
  const issuedRecords = mockIssued.filter((r) => r.certificateNumber);

  const handleIssue = (record: InspectionRecord) => {
    setSelectedRecord(record);
    setCertificateNumber(`HZ${new Date().getFullYear()}${String(Date.now()).slice(-6)}`);
    setNotes('');
    setResult('pass');
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!certificateNumber.trim()) {
      showNotification('请输入合格标编号', 'warning');
      return;
    }
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1000));
    setLoading(false);
    showNotification(`已核发合格标 ${certificateNumber}`, 'success');
    setIsModalOpen(false);
  };

  const handlePrint = (record: InspectionRecord) => {
    showNotification(`正在打印 ${record.certificateNumber}`, 'info');
  };

  return (
    <div className="min-h-screen bg-gov-dark p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white">合格标核发</h1>
        <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gov-light/30 text-gray-300 hover:bg-gov-light/50 transition-colors">
          <RefreshCw size={18} />
          刷新
        </button>
      </div>

      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveTab('pending')}
          className={`px-6 py-2 rounded-lg transition-colors ${
            activeTab === 'pending'
              ? 'bg-gov-accent text-white'
              : 'bg-gov-light/30 text-gray-300 hover:bg-gov-light/50'
          }`}
        >
          待核发 ({pendingRecords.length})
        </button>
        <button
          onClick={() => setActiveTab('issued')}
          className={`px-6 py-2 rounded-lg transition-colors ${
            activeTab === 'issued'
              ? 'bg-gov-accent text-white'
              : 'bg-gov-light/30 text-gray-300 hover:bg-gov-light/50'
          }`}
        >
          已核发 ({issuedRecords.length})
        </button>
      </div>

      {loading && (
        <div className="flex justify-center py-8">
          <LoadingSpinner />
        </div>
      )}

      <div className="bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm overflow-hidden">
        {activeTab === 'pending' ? (
          pendingRecords.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gov-light/30">
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">号码</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">检测时间</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">检测员</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">检测结果</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingRecords.map((record) => (
                    <tr key={record.id} className="border-b border-gov-light/20 hover:bg-gov-light/20">
                      <td className="px-6 py-4">
                        <span className="text-lg font-mono font-bold text-gov-glow">
                          {formatTicketNumber('A001')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-300">
                        {formatDateTime(record.inspectionDate)}
                      </td>
                      <td className="px-6 py-4 text-gray-300">{record.inspector}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColor(record.result)}`}>
                          {statusLabel(record.result)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => { setResult('pass'); handleIssue(record); }}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors text-sm"
                          >
                            <Check size={16} />
                            合格
                          </button>
                          <button
                            onClick={() => { setResult('fail'); handleIssue(record); }}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors text-sm"
                          >
                            <X size={16} />
                            不合格
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty description="暂无待核发的记录" />
          )
        ) : (
          issuedRecords.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gov-light/30">
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">合格标编号</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">号码</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">检测结果</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">核发时间</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {issuedRecords.map((record) => (
                    <tr key={record.id} className="border-b border-gov-light/20 hover:bg-gov-light/20">
                      <td className="px-6 py-4">
                        <span className="font-mono text-gov-glow font-medium">{record.certificateNumber}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-lg font-mono font-bold text-white">
                          {formatTicketNumber('A002')}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColor(record.result)}`}>
                          {statusLabel(record.result)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-300">
                        {record.certificateIssuedAt && formatDateTime(record.certificateIssuedAt)}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => handlePrint(record)}
                          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gov-accent/20 text-gov-glow hover:bg-gov-accent/30 transition-colors text-sm"
                        >
                          <Printer size={16} />
                          打印
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty description="暂无已核发的记录" />
          )
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="核发合格标"
        onConfirm={handleSubmit}
        confirmText="确认核发"
        loading={loading}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-2">检测结果</label>
            <div className="flex gap-3">
              <button
                onClick={() => setResult('pass')}
                className={`flex-1 py-3 rounded-xl transition-colors ${
                  result === 'pass'
                    ? 'bg-green-500 text-white'
                    : 'bg-gov text-gray-300 hover:bg-gov-light/50'
                }`}
              >
                <Check className="mx-auto mb-1" size={24} />
                合格
              </button>
              <button
                onClick={() => setResult('fail')}
                className={`flex-1 py-3 rounded-xl transition-colors ${
                  result === 'fail'
                    ? 'bg-red-500 text-white'
                    : 'bg-gov text-gray-300 hover:bg-gov-light/50'
                }`}
              >
                <X className="mx-auto mb-1" size={24} />
                不合格
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">合格标编号</label>
            <div className="relative">
              <FileCheck size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={certificateNumber}
                onChange={(e) => setCertificateNumber(e.target.value.toUpperCase())}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white font-mono focus:border-gov-glow focus:outline-none uppercase"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">备注（可选）</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="请输入备注信息"
              rows={3}
              className="w-full px-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white focus:border-gov-glow focus:outline-none resize-none"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
