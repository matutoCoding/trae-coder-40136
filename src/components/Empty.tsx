import { Inbox } from 'lucide-react';

interface EmptyProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
}

export default function Empty({
  title = '暂无数据',
  description = '这里暂时没有任何内容',
  icon,
}: EmptyProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-20 h-20 rounded-full bg-gov-light/30 flex items-center justify-center mb-6">
        {icon || <Inbox size={40} className="text-gray-500" />}
      </div>
      <h3 className="text-xl font-medium text-white mb-2">{title}</h3>
      <p className="text-gray-400 max-w-sm">{description}</p>
    </div>
  );
}
