import { useState, useEffect, useRef } from 'react';
import { Check, Printer, FileCheck, RefreshCw, Search, Car, FileText, Award } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { certificateApi } from '@/api/certificate';
import Modal from '@/components/Modal';
import Empty from '@/components/Empty';
import { LoadingSpinner } from '@/components/Loading';
import { formatDateTime, formatTicketNumber, statusLabel, statusColor, vehicleTypeLabel } from '@/utils/format';
import type { InspectionRecord, IssueCertificateRequest } from '@/types';

export default function CertificatePage() {
  const [activeTab, setActiveTab] = useState<'pending' | 'issued'>('pending');
  const [selectedRecord, setSelectedRecord] = useState<InspectionRecord | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [certificateNumber, setCertificateNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [justIssuedId, setJustIssuedId] = useState<string | null>(null);

  const [pendingRecords, setPendingRecords] = useState<InspectionRecord[]>([]);
  const [issuedRecords, setIssuedRecords] = useState<InspectionRecord[]>([]);

  const pendingSearchRef = useRef<HTMLInputElement>(null);
  const issuedSearchRef = useRef<HTMLInputElement>(null);

  const { showNotification } = useAppStore();

  const generateCertNumber = () => {
    const year = new Date().getFullYear();
    const random = Math.floor(100000 + Math.random() * 900000);
    return `HZ${year}${random}`;
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [pendingRes, issuedRes] = await Promise.all([
        certificateApi.getPending(),
        certificateApi.getHistory(),
      ]);
      if (pendingRes.success && pendingRes.data) {
        setPendingRecords(pendingRes.data.filter((r) => r.result === 'pass'));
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

  useEffect(() => {
    if (justIssuedId) {
      const timer = setTimeout(() => setJustIssuedId(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [justIssuedId]);

  const handleIssue = (record: InspectionRecord) => {
    setSelectedRecord(record);
    setCertificateNumber(generateCertNumber());
    setNotes(record.notes || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!selectedRecord) return;
    if (!certificateNumber.trim()) {
      showNotification('请输入合格标编号', 'warning');
      return;
    }

    setSubmitLoading(true);
    try {
      const reqData: IssueCertificateRequest = {
        recordId: selectedRecord.id,
        certificateNumber: certificateNumber.toUpperCase(),
        notes,
      };
      const res = await certificateApi.issueCertificate(reqData);

      if (res.success && res.data) {
        showNotification(`✅ 已核发合格标 ${certificateNumber.toUpperCase()}`, 'success');
        const issuedCertNum = certificateNumber.toUpperCase();
        setIsModalOpen(false);
        
        setPendingRecords((prev) => prev.filter((r) => r.id !== selectedRecord.id));
        setIssuedRecords((prev) => [res.data!, ...prev]);
        
        setJustIssuedId(res.data.id);
        setActiveTab('issued');
        setSearchKeyword(issuedCertNum);
        
        setTimeout(() => {
          const input = issuedSearchRef.current;
          if (input) {
            input.focus();
            input.select();
          }
        }, 300);
      } else {
        showNotification(res.error || '核发失败', 'error');
      }
    } catch (err) {
      showNotification('网络错误，请重试', 'error');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handlePrint = (record: InspectionRecord) => {
    showNotification(`🖨️ 正在打印合格标 ${record.certificateNumber}`, 'info');
  };

  const filteredPending = pendingRecords.filter((r) => {
    if (!searchKeyword.trim()) return true;
    if (activeTab !== 'pending') return true;
    const kw = searchKeyword.toLowerCase().trim();
    return (
      r.vehicle?.plateNumber?.toLowerCase().includes(kw) ||
      r.ticket?.ticketNumber?.toLowerCase().includes(kw) ||
      r.lane?.name?.toLowerCase().includes(kw) ||
      r.inspector?.toLowerCase().includes(kw) ||
      (r.vehicle?.ownerName?.toLowerCase().includes(kw))
    );
  });

  const filteredIssued = issuedRecords.filter((r) => {
    if (!searchKeyword.trim()) return true;
    if (activeTab !== 'issued') return true;
    const kw = searchKeyword.toLowerCase().trim();
    return (
      (r.certificateNumber?.toLowerCase().includes(kw)) ||
      r.vehicle?.plateNumber?.toLowerCase().includes(kw) ||
      r.ticket?.ticketNumber?.toLowerCase().includes(kw) ||
      r.lane?.name?.toLowerCase().includes(kw) ||
      (r.vehicle?.ownerName?.toLowerCase().includes(kw))
    );
  });

  const displayRecords = activeTab === 'pending' ? filteredPending : filteredIssued;

  const issuedCountToday = issuedRecords.filter((r) => {
    if (!r.certificateIssuedAt) return false;
    const today = new Date().toDateString();
    return new Date(r.certificateIssuedAt).toDateString() === today;
  }).length;

  return (
    <div className="min-h-screen bg-gov-dark p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Award className="text-gov-glow" size={28} />
            合格标核发
          </h1>
          <p className="text-sm text-gray-400 mt-1">仅处理检测合格且尚未核发合格标的记录</p>
        </div>
        <div className="flex gap-3">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              ref={activeTab === 'pending' ? pendingSearchRef : issuedSearchRef}
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder={
                activeTab === 'pending'
                  ? '搜索车牌号/号码/车主/检测线'
                  : '搜索证书号/车牌号/号码/车主'
              }
              className="pl-10 pr-4 py-2 rounded-lg bg-gov border border-gov-light/30 text-white w-72 focus:border-gov-glow focus:outline-none focus:ring-1 focus:ring-gov-glow/50"
            />
            {searchKeyword && (
              <button
                onClick={() => setSearchKeyword('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white text-xs px-1"
              >
                ✕
              </button>
            )}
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
          onClick={() => { setActiveTab('pending'); setSearchKeyword(''); }}
          className={`px-6 py-2 rounded-lg transition-colors flex items-center gap-2 ${
            activeTab === 'pending'
              ? 'bg-gov-accent text-white shadow-lg shadow-gov-accent/20'
              : 'bg-gov-light/30 text-gray-300 hover:bg-gov-light/50'
          }`}
        >
          <FileText size={18} />
          待核发
          {pendingRecords.length > 0 && (
            <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === 'pending' ? 'bg-white/20' : 'bg-gov-accent/50 text-white'}`}>
              {pendingRecords.length}
            </span>
          )}
        </button>
        <button
          onClick={() => { setActiveTab('issued'); setSearchKeyword(''); }}
          className={`px-6 py-2 rounded-lg transition-colors flex items-center gap-2 ${
            activeTab === 'issued'
              ? 'bg-gov-accent text-white shadow-lg shadow-gov-accent/20'
              : 'bg-gov-light/30 text-gray-300 hover:bg-gov-light/50'
          }`}
        >
          <Award size={18} />
          已核发
          {issuedRecords.length > 0 && (
            <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === 'issued' ? 'bg-white/20' : 'bg-gov-accent/50 text-white'}`}>
              {issuedRecords.length}
            </span>
          )}
        </button>
      </div>

      {loading && (
        <div className="flex justify-center py-8">
          <LoadingSpinner />
        </div>
      )}

      {justIssuedId && activeTab === 'issued' && (
        <div className="mb-4 p-4 rounded-xl bg-green-500/10 border border-green-500/40 flex items-center gap-3">
          <Check size={20} className="text-green-400" />
          <div>
            <p className="text-green-400 font-medium">✅ 核发成功！已自动切换到已核发列表，下面高亮显示刚核发的记录</p>
            <p className="text-xs text-gray-400 mt-0.5">建议使用右上角搜索功能按证书号精确查找历史记录</p>
          </div>
        </div>
      )}

      <div className="bg-gov-light/30 rounded-2xl border border-gov-light/30 backdrop-blur-sm overflow-hidden">
        {displayRecords.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gov-light/30 bg-gov/30">
                  {activeTab === 'pending' ? (
                    <>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">排队号码</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">车牌号/车主</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">车辆类型</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">检测线</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">检测完成时间</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">检测员</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">检测结果</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">操作</th>
                    </>
                  ) : (
                    <>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">合格标编号</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">排队号码</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">车牌号/车主</th>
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
                  <tr
                    key={record.id}
                    className={`border-b border-gov-light/20 hover:bg-gov-light/15 transition-colors ${
                      justIssuedId === record.id
                        ? 'bg-green-500/15 animate-pulse'
                        : ''
                    }`}
                  >
                    {activeTab === 'pending' ? (
                      <>
                        <td className="px-6 py-4">
                          <span className="text-xl font-mono font-bold text-gov-glow">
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
                              {record.vehicle.ownerName}
                              {record.vehicle.phone ? ` · ${record.vehicle.phone}` : ''}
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
                        <td className="px-6 py-4 text-gray-300 text-sm">
                          {formatDateTime(record.inspectionDate)}
                        </td>
                        <td className="px-6 py-4 text-gray-300">{record.inspector}</td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColor(record.result)}`}>
                            {statusLabel(record.result)}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => handleIssue(record)}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-green-500/30 to-gov-accent/30 text-green-400 hover:from-green-500/50 hover:to-gov-accent/50 border border-green-500/30 transition-all text-sm font-medium"
                          >
                            <Check size={16} />
                            核发合格标
                          </button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-gov-glow to-purple-500 flex items-center justify-center">
                              <Award size={18} className="text-white" />
                            </div>
                            <div>
                              <span className="font-mono text-gov-glow font-bold text-lg tracking-wide">
                                {record.certificateNumber}
                              </span>
                              {justIssuedId === record.id && (
                                <span className="ml-2 px-2 py-0.5 rounded bg-green-500/30 text-green-300 text-xs animate-bounce">
                                  NEW
                                </span>
                              )}
                            </div>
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
                          {record.vehicle?.ownerName && (
                            <p className="text-xs text-gray-500 mt-1 ml-6">
                              {record.vehicle.ownerName}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-4 text-gray-300">
                          {record.lane?.name || '-'}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColor(record.result)}`}>
                            {statusLabel(record.result)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-300 text-sm">
                          {record.certificateIssuedAt && formatDateTime(record.certificateIssuedAt)}
                        </td>
                        <td className="px-6 py-4 text-gray-300">{record.inspector}</td>
                        <td className="px-6 py-4">
                          <div className="flex gap-2">
                            <button
                              onClick={() => handlePrint(record)}
                              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gov-accent/20 text-gov-glow hover:bg-gov-accent/40 border border-gov-glow/30 transition-colors text-sm"
                            >
                              <Printer size={16} />
                              打印
                            </button>
                          </div>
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
                ? '暂无待核发的合格记录。车辆检测合格后会出现在这里。'
                : searchKeyword.trim()
                ? `未找到包含「${searchKeyword}」的核发记录`
                : '暂无已核发的合格标记录。'
            }
            icon={activeTab === 'pending' ? <FileText size={40} className="text-gray-500" /> : <Award size={40} className="text-gray-500" />}
          />
        )}
      </div>

      {activeTab === 'pending' && (
        <div className="mt-4 p-4 rounded-xl bg-gov-light/20 border border-gov-light/30">
          <div className="flex gap-8 flex-wrap">
            <div>
              <span className="text-gray-400 text-sm">待核发总数：</span>
              <span className="text-white font-bold text-2xl ml-2">{pendingRecords.length}</span>
              {pendingRecords.length > 0 && (
                <span className="text-xs text-yellow-400 ml-3">⚠️ 请及时处理</span>
              )}
            </div>
            <div>
              <span className="text-gray-400 text-sm">搜索匹配：</span>
              <span className="text-gov-glow font-bold text-2xl ml-2">{filteredPending.length}</span>
              <span className="text-gray-500 text-sm ml-2">条</span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'issued' && (
        <div className="mt-4 p-4 rounded-xl bg-gov-light/20 border border-gov-light/30">
          <div className="flex gap-8 flex-wrap">
            <div>
              <span className="text-gray-400 text-sm">历史核发总数：</span>
              <span className="text-gov-glow font-bold text-2xl ml-2">{issuedRecords.length}</span>
            </div>
            <div>
              <span className="text-gray-400 text-sm">今日核发：</span>
              <span className="text-white font-bold text-2xl ml-2">{issuedCountToday}</span>
            </div>
            {searchKeyword.trim() && (
              <div>
                <span className="text-gray-400 text-sm">搜索匹配：</span>
                <span className="text-green-400 font-bold text-2xl ml-2">{filteredIssued.length}</span>
                <span className="text-gray-500 text-sm ml-2">条</span>
              </div>
            )}
          </div>
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => !submitLoading && setIsModalOpen(false)}
        title="核发机动车检验合格标志"
        onConfirm={handleSubmit}
        confirmText="✅ 确认核发"
        loading={submitLoading}
      >
        <div className="space-y-5">
          {selectedRecord && (
            <div className="p-5 rounded-xl bg-gradient-to-br from-gov to-gov-light/40 border border-gov-glow/30">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gov-light/30">
                <FileCheck size={20} className="text-gov-glow" />
                <h4 className="text-white font-semibold">检测合格信息确认</h4>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-400">排队号码：</span>
                    <span className="text-white font-mono font-bold text-lg">
                      {selectedRecord.ticket?.ticketNumber
                        ? formatTicketNumber(selectedRecord.ticket.ticketNumber)
                        : '-'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">号牌号码：</span>
                    <span className="text-white font-medium">
                      {selectedRecord.vehicle?.plateNumber || '-'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">车辆类型：</span>
                    <span className="text-white">
                      {selectedRecord.vehicle ? vehicleTypeLabel(selectedRecord.vehicle.vehicleType) : '-'}
                    </span>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-400">所有人：</span>
                    <span className="text-white">
                      {selectedRecord.vehicle?.ownerName || '-'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">检测线：</span>
                    <span className="text-white">{selectedRecord.lane?.name || '-'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">检测时间：</span>
                    <span className="text-white">
                      {formatDateTime(selectedRecord.inspectionDate)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-gov-light/30 text-center">
                <span className={`px-4 py-1.5 rounded-full text-sm font-semibold ${statusColor(selectedRecord.result)}`}>
                  ✅ {statusLabel(selectedRecord.result)}，准予核发
                </span>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm text-gray-400 mb-2">
              合格标编号 <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Award size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gov-glow" />
              <input
                type="text"
                value={certificateNumber}
                onChange={(e) => setCertificateNumber(e.target.value.toUpperCase())}
                placeholder="输入或自动生成证书编号"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-gov border-2 border-gov-glow/40 text-white font-mono text-lg tracking-wider focus:border-gov-glow focus:outline-none focus:ring-2 focus:ring-gov-glow/20 uppercase"
              />
            </div>
            <div className="mt-2 flex justify-between items-center">
              <button
                type="button"
                onClick={() => setCertificateNumber(generateCertNumber())}
                className="text-xs text-gov-glow hover:underline hover:text-gov-glow/80"
              >
                🔄 重新生成随机编号
              </button>
              <span className="text-xs text-gray-500">
                格式：HZ + 年份 + 6位数字，例如 HZ{new Date().getFullYear()}123456
              </span>
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">备注说明 <span className="text-gray-600">(选填)</span></label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="请输入备注信息，例如：委托核发、异地检验等"
              rows={2}
              className="w-full px-4 py-3 rounded-xl bg-gov border border-gov-light/30 text-white focus:border-gov-glow focus:outline-none resize-none text-sm"
            />
          </div>

          <div className="p-3 rounded-lg bg-yellow-500/5 border border-yellow-500/20 text-xs text-yellow-500/80">
            ⚠️ 提示：核发成功后将自动切换到已核发列表，您可以使用搜索功能按证书号或车牌号快速查找此记录
          </div>
        </div>
      </Modal>
    </div>
  );
}
