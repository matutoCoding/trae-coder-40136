import { useState, useEffect } from 'react';
import { Check, X, Printer, FileCheck, RefreshCw, Search, Car, FileText } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { certificateApi } from '@/api/certificate';
import { queueApi } from '@/api/queue';
import Modal from '@/components/Modal';
import Empty from '@/components/Empty';
import { LoadingSpinner } from '@/components/Loading';
import { formatDateTime, formatTicketNumber, statusLabel, statusColor, vehicleTypeLabel } from '@/utils/format';
import type { InspectionRecord, InspectionResult, CompleteInspectionRequest } from '@/types';

export default function CertificatePage() {
  const [activeTab, setActiveTab] = useState<'pending' | 'issued'>('pending');
  const [selectedRecord, setSelectedRecord] = useState<InspectionRecord | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [certificateNumber, setCertificateNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [result, setResult] = useState<InspectionResult>('pass');
  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');

  const [pendingRecords, setPendingRecords] = useState<InspectionRecord[]>([]);
  const [issuedRecords, setIssuedRecords] = useState<InspectionRecord[]>([]);

  const { showNotification } = useAppStore();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [pendingRes, issuedRes] = await Promise.all([
        certificateApi.getPending(),
        certificateApi.getHistory(),
      ]);
      if (pendingRes.success && pendingRes.data) {
        setPendingRecords(pendingRes.data);
      }
      if (issuedRes.success && issuedRes.data) {
        setIssuedRecords(issuedRes.data);
      }
    } catch (err) {
      showNotification('加载数据失败', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const generateCertNumber = () => {
    const year = new Date().getFullYear();
    const random = Math.floor(100000 + Math.random() * 900000);
    return `HZ${year}${random}`;
  };

  const handleIssue = (record: InspectionRecord, defaultResult: InspectionResult = 'pass') => {
    setSelectedRecord(record);
    setCertificateNumber(generateCertNumber());
    setNotes(record.notes || '');
    setResult(defaultResult);
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!selectedRecord) return;

    if (result === 'pass' && !certificateNumber.trim()) {
      showNotification('请输入合格标编号', 'warning');
      return;
    }

    setSubmitLoading(true);
    try {
      if (result === 'pass') {
        const res = await certificateApi.issueCertificate({
          recordId: selectedRecord.id,
          certificateNumber: certificateNumber.toUpperCase(),
          notes,
        });

        if (res.success) {
          showNotification(`已核发合格标 ${certificateNumber.toUpperCase()}`, 'success');
          setIsModalOpen(false);
          fetchData();
        } else {
          showNotification(res.error || '核发失败', 'error');
        }
      } else {
        const updateRes = await queueApi.complete({
          ticketId: selectedRecord.ticketId,
          result: 'fail',
          inspector: selectedRecord.inspector || '系统',
          notes,
        } as CompleteInspectionRequest);

        if (updateRes.success) {
          showNotification('已确认检测不合格', 'success');
          setIsModalOpen(false);
          fetchData();
        } else {
          showNotification('操作失败', 'error');
        }
      }
    } catch (err) {
      showNotification('网络错误，请重试', 'error');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handlePrint = (record: InspectionRecord) => {
    showNotification(`正在打印 ${record.certificateNumber}`, 'info');
  };

  const filteredPending = pendingRecords.filter((r) => {
    if (!searchKeyword.trim()) return true;
    const kw = searchKeyword.toLowerCase();
    return (
      r.vehicle?.plateNumber?.toLowerCase().includes(kw) ||
      r.ticket?.ticketNumber?.toLowerCase().includes(kw) ||
      r.lane?.name?.toLowerCase().includes(kw) ||
      r.inspector?.toLowerCase().includes(kw)
    );
  });

  const filteredIssued = issuedRecords.filter((r) => {
    if (!searchKeyword.trim()) return true;
    const kw = searchKeyword.toLowerCase();
    return (
      r.certificateNumber?.toLowerCase().includes(kw) ||
      r.vehicle?.plateNumber?.toLowerCase().includes(kw) ||
      r.ticket?.ticketNumber?.toLowerCase().includes(kw)
    );
  });

  const displayRecords = activeTab === 'pending' ? filteredPending : filteredIssued;

  return (
    <div className="min-h-screen bg-gov-dark p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white">合格标核发</h1>
        <div className="flex gap-3">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder={activeTab === 'pending' ? '搜索车牌号/号码/检测线' : '搜索证书号/车牌号/号码'}
              className="pl-10 pr-4 py-2 rounded-lg bg-gov border border-gov-light/30 text-white w-64 focus:border-gov-glow focus:outline-none"
            />
          </div>
          <button
            onClick={fetchData}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gov-light/30 text-gray-300 hover:bg-gov-light/50 transition-colors"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            刷新
          </button>
        </div>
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
        {displayRecords.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gov-light/30">
                  {activeTab === 'pending' ? (
                    <>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">排队号码</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">车牌号</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">车辆类型</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">检测线</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">检测时间</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">检测员</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">检测结果</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">操作</th>
                    </>
                  ) : (
                    <>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">合格标编号</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">排队号码</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">车牌号</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">检测线</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">检测结果</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">核发时间</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">检测员</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">操作</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {displayRecords.map((record) => (
                  <tr key={record.id} className="border-b border-gov-light/20 hover:bg-gov-light/20 transition-colors">
                    {activeTab === 'pending' ? (
                      <>
                        <td className="px-6 py-4">
                          <span className="text-lg font-mono font-bold text-gov-glow">
                            {record.ticket?.ticketNumber
                              ? formatTicketNumber(record.ticket.ticketNumber)
                              : '-'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Car size={16} className="text-gray-400" />
                            <span className="text-white font-medium">
                              {record.vehicle?.plateNumber || '未知'}
                            </span>
                          </div>
                          {record.vehicle?.ownerName && (
                            <p className="text-xs text-gray-500 mt-1 ml-6">
                              车主: {record.vehicle.ownerName}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-4 text-gray-300">
                          {record.vehicle ? vehicleTypeLabel(record.vehicle.vehicleType) : '-'}
                        </td>
                        <td className="px-6 py-4 text-gray-300">
                          {record.lane?.name || '-'}
                          {record.lane?.code && (
                            <span className="text-xs text-gray-500 ml-1">({record.lane.code})</span>
                          )}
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
                              onClick={() => handleIssue(record, 'pass')}
                              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors text-sm"
                            >
                              <Check size={16} />
                              合格核发
                            </button>
                            <button
                              onClick={() => handleIssue(record, 'fail')}
                              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors text-sm"
                            >
                              <X size={16} />
                              不合格
                            </button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <FileCheck size={18} className="text-gov-glow" />
                            <span className="font-mono text-gov-glow font-bold text-lg">
                              {record.certificateNumber}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-lg font-mono font-bold text-white">
                            {record.ticket?.ticketNumber
                              ? formatTicketNumber(record.ticket.ticketNumber)
                              : '-'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Car size={16} className="text-gray-400" />
                            <span className="text-white font-medium">
                              {record.vehicle?.plateNumber || '未知'}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-300">
                          {record.lane?.name || '-'}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColor(record.result)}`}>
                            {statusLabel(record.result)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-300">
                          {record.certificateIssuedAt && formatDateTime(record.certificateIssuedAt)}
                        </td>
                        <td className="px-6 py-4 text-gray-300">{record.inspector}</td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => handlePrint(record)}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gov-accent/20 text-gov-glow hover:bg-gov-accent/30 transition-colors text-sm"
                          >
                            <Printer size={16} />
                            打印
                          </button>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            description={
              activeTab === 'pending'
                ? '暂无待核发的检测记录。车辆完成检测后会出现在这里。'
                : '暂无已核发的合格标记录。'
            }
            icon={<FileText size={40} className="text-gray-500" />}
          />
        )}
      </div>

      {activeTab === 'pending' && pendingRecords.length > 0 && (
        <div className="mt-4 p-4 rounded-xl bg-gov-light/20 border border-gov-light/30">
          <div className="flex gap-8 text-sm">
            <div>
              <span className="text-gray-400">待处理总数：</span>
              <span className="text-white font-bold text-lg ml-2">{pendingRecords.length}</span>
            </div>
            <div>
              <span className="text-gray-400">待核发（合格）：</span>
              <span className="text-green-400 font-bold text-lg ml-2">
                {pendingRecords.filter((r) => r.result === 'pass').length}
              </span>
            </div>
            <div>
              <span className="text-gray-400">待确认（不合格）：</span>
              <span className="text-red-400 font-bold text-lg ml-2">
                {pendingRecords.filter((r) => r.result === 'fail' || r.result === 'pending').length}
              </span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'issued' && issuedRecords.length > 0 && (
        <div className="mt-4 p-4 rounded-xl bg-gov-light/20 border border-gov-light/30">
          <div className="flex gap-8 text-sm">
            <div>
              <span className="text-gray-400">已核发总数：</span>
              <span className="text-gov-glow font-bold text-lg ml-2">{issuedRecords.length}</span>
            </div>
            <div>
              <span className="text-gray-400">今日核发：</span>
              <span className="text-white font-bold text-lg ml-2">
                {
                  issuedRecords.filter((r) => {
                    if (!r.certificateIssuedAt) return false;
                    const today = new Date().toDateString();
                    return new Date(r.certificateIssuedAt).toDateString() === today;
                  }).length
                }
              </span>
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => !submitLoading && setIsModalOpen(false)}
        title={result === 'pass' ? '核发合格标' : '确认检测结果'}
        onConfirm={handleSubmit}
        confirmText={result === 'pass' ? '确认核发' : '确认结果'}
        loading={submitLoading}
      >
        <div className="space-y-4">
          {selectedRecord && (
            <div className="p-4 rounded-xl bg-gov border border-gov-light/30">
              <h4 className="text-sm text-gray-400 mb-3">检测信息</h4>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-400">号码：</span>
                  <span className="text-white font-mono font-bold ml-1">
                    {selectedRecord.ticket?.ticketNumber
                      ? formatTicketNumber(selectedRecord.ticket.ticketNumber)
                      : '-'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">车牌：</span>
                  <span className="text-white font-medium ml-1">
                    {selectedRecord.vehicle?.plateNumber || '-'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">检测线：</span>
                  <span className="text-white ml-1">{selectedRecord.lane?.name || '-'}</span>
                </div>
                <div>
                  <span className="text-gray-400">检测时间：</span>
                  <span className="text-white ml-1">{formatDateTime(selectedRecord.inspectionDate)}</span>
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm text-gray-400 mb-2">检测结果</label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setResult('pass')}
                className={`flex-1 py-3 rounded-xl transition-colors ${
                  result === 'pass'
                    ? 'bg-green-500 text-white'
                    : 'bg-gov text-gray-300 hover:bg-gov-light/50'
                }`}
              >
                <Check className="mx-auto mb-1" size={24} />
                合格（发标）
              </button>
              <button
                type="button"
                onClick={() => setResult('fail')}
                className={`flex-1 py-3 rounded-xl transition-colors ${
                  result === 'fail'
                    ? 'bg-red-500 text-white'
                    : 'bg-gov text-gray-300 hover:bg-gov-light/50'
                }`}
              >
                <X className="mx-auto mb-1" size={24} />
                不合格（不发）
              </button>
            </div>
          </div>

          {result === 'pass' && (
            <div>
              <label className="block text-sm text-gray-400 mb-2">合格标编号 <span className="text-red-400">*</span></label>
              <div className="relative">
                <FileCheck size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={certificateNumber}
                  onChange={(e) => setCertificateNumber(e.target.value.toUpperCase())}
                  placeholder="请输入或自动生成"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white font-mono focus:border-gov-glow focus:outline-none uppercase"
                />
              </div>
              <button
                type="button"
                onClick={() => setCertificateNumber(generateCertNumber())}
                className="mt-2 text-xs text-gov-glow hover:underline"
              >
                重新生成编号
              </button>
            </div>
          )}

          <div>
            <label className="block text-sm text-gray-400 mb-2">备注（可选）</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={result === 'pass' ? '请输入备注信息' : '请输入不合格原因等备注'}
              rows={3}
              className="w-full px-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white focus:border-gov-glow focus:outline-none resize-none"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
