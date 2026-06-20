export const formatTicketNumber = (num: string): string => {
  return num.toUpperCase();
};

export const formatPlateNumber = (plate: string): string => {
  return plate.toUpperCase().replace(/\s/g, '');
};

export const formatDateTime = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatTime = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatDate = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
};

export const formatDuration = (minutes: number): string => {
  if (minutes < 60) return `${minutes}分钟`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}小时${mins}分钟` : `${hours}小时`;
};

export const vehicleTypeLabel = (type: string): string => {
  const labels: Record<string, string> = {
    car: '小型轿车',
    truck: '货车',
    motorcycle: '摩托车',
    bus: '客车',
  };
  return labels[type] || type;
};

export const statusLabel = (status: string): string => {
  const labels: Record<string, string> = {
    waiting: '等待中',
    calling: '叫号中',
    processing: '检测中',
    missed: '过号',
    completed: '已完成',
    void: '已作废',
    active: '运行中',
    inactive: '停用',
    maintenance: '维护中',
    scheduled: '已排期',
    in_progress: '进行中',
    cancelled: '已取消',
    pass: '合格',
    fail: '不合格',
    pending: '待检测',
  };
  return labels[status] || status;
};

export const statusColor = (status: string): string => {
  const colors: Record<string, string> = {
    waiting: 'bg-yellow-100 text-yellow-800',
    calling: 'bg-blue-100 text-blue-800',
    processing: 'bg-green-100 text-green-800',
    missed: 'bg-red-100 text-red-800',
    completed: 'bg-gray-100 text-gray-800',
    void: 'bg-gray-300 text-gray-600',
    active: 'bg-green-100 text-green-800',
    inactive: 'bg-gray-100 text-gray-800',
    maintenance: 'bg-orange-100 text-orange-800',
    pass: 'bg-green-100 text-green-800',
    fail: 'bg-red-100 text-red-800',
    pending: 'bg-yellow-100 text-yellow-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
};
