import { useEffect, useState } from 'react';
import type { QueueTicket } from '@/types';
import { formatTicketNumber } from '@/utils/format';

interface CallingDisplayProps {
  ticket: QueueTicket | null;
  laneName?: string;
}

export default function CallingDisplay({ ticket, laneName }: CallingDisplayProps) {
  const [displayNumber, setDisplayNumber] = useState('');
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    if (ticket) {
      setAnimate(true);
      const target = ticket.ticketNumber;
      let current = '';
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let iterations = 0;
      const interval = setInterval(() => {
        if (iterations >= 10) {
          setDisplayNumber(target);
          clearInterval(interval);
          setTimeout(() => setAnimate(false), 500);
          return;
        }
        current = target.split('').map((c, i) => {
          if (i < Math.floor(iterations / 2)) return c;
          return chars[Math.floor(Math.random() * chars.length)];
        }).join('');
        setDisplayNumber(current);
        iterations++;
      }, 50);
      return () => clearInterval(interval);
    } else {
      setDisplayNumber('--');
    }
  }, [ticket]);

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center p-8">
      <div className="absolute inset-0 bg-gradient-to-br from-gov-accent/20 via-transparent to-gov-glow/20 rounded-2xl" />
      <div className="relative z-10 text-center">
        <p className="text-lg text-gray-400 mb-4">当前叫号</p>
        <div className={`relative ${animate ? 'animate-numberScroll' : ''}`}>
          {animate && (
            <div className="absolute inset-0 bg-gradient-to-t from-gov-glow/20 to-transparent animate-pulse rounded-2xl" />
          )}
          <h1 className="text-[120px] md:text-[180px] font-bold font-mono text-transparent bg-clip-text bg-gradient-to-r from-gov-glow via-blue-400 to-gov-glow leading-none">
            {displayNumber}
          </h1>
        </div>
        {ticket && (
          <div className="mt-8 space-y-4 animate-fadeIn">
            <div className="text-3xl font-mono text-white">
              {ticket.vehicle.plateNumber}
            </div>
            {laneName && (
              <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-gov-accent/30 border border-gov-glow/50">
                <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
                <span className="text-gov-glow font-medium">{laneName}</span>
              </div>
            )}
          </div>
        )}
        {!ticket && (
          <div className="mt-8 text-gray-500 text-xl">
            等待叫号...
          </div>
        )}
      </div>
    </div>
  );
}
