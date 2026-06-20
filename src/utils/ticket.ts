export const generateTicketNumber = (sequence: number): string => {
  const letter = String.fromCharCode(65 + Math.floor(sequence / 1000));
  const num = (sequence % 1000).toString().padStart(3, '0');
  return `${letter}${num}`;
};

export const provinces: string[] = [
  '京',
  '津',
  '沪',
  '渝',
  '冀',
  '豫',
  '云',
  '辽',
  '黑',
  '湘',
  '皖',
  '鲁',
  '新',
  '苏',
  '浙',
  '赣',
  '鄂',
  '桂',
  '甘',
  '晋',
  '蒙',
  '陕',
  '吉',
  '闽',
  '贵',
  '粤',
  '青',
  '藏',
  '川',
  '宁',
  '琼',
];
