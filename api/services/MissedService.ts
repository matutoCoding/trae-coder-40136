import { QueueRepository } from '../repositories/QueueRepository';
import { QueueService } from './QueueService';
import { v4 as uuidv4 } from 'uuid';
import type { QueueTicket } from '../../shared/types';

export const MissedService = {
  getMissedTickets(): QueueTicket[] {
    const allTickets = QueueRepository.listMissed();
    const waitingTickets = QueueRepository.listWaiting();
    const processingTickets = QueueRepository.listProcessing();
    const callingTickets = QueueRepository.findByStatus('calling');
    const voidTickets = QueueRepository.findByStatus('void');
    
    const allRelated = [...allTickets, ...waitingTickets, ...processingTickets, ...callingTickets, ...voidTickets];
    
    const seen = new Set<string>();
    const result: QueueTicket[] = [];
    
    for (const ticket of allRelated) {
      if (seen.has(ticket.id)) continue;
      if (ticket.missedCount <= 0 && ticket.status !== 'void') continue;
      if (ticket.status === 'completed') continue;
      seen.add(ticket.id);
      result.push(ticket);
    }
    
    return result.sort((a, b) => {
      const statusOrder: Record<string, number> = { missed: 0, calling: 1, waiting: 2, processing: 3, void: 4 };
      const orderA = statusOrder[a.status] ?? 99;
      const orderB = statusOrder[b.status] ?? 99;
      if (orderA !== orderB) return orderA - orderB;
      return a.position - b.position;
    });
  },

  requeueToEnd(ticketId: string): QueueTicket | null {
    return QueueService.requeueMissed(ticketId);
  },

  voidMissedTicket(ticketId: string): QueueTicket | null {
    return QueueService.voidTicket(ticketId);
  },

  getMissedStats(): { todayMissed: number; totalMissed: number; autoVoided: number } {
    const today = new Date().toISOString().split('T')[0];
    const missedTickets = QueueRepository.listMissed();
    const voidTickets = QueueRepository.findByStatus('void');
    const allRelatedTickets = [...missedTickets, ...voidTickets];

    const todayMissed = allRelatedTickets.filter(
      (t) => t.missedCount > 0 && t.createdAt.toISOString().split('T')[0] === today
    ).length;

    const totalMissed = allRelatedTickets.filter(
      (t) => t.missedCount > 0
    ).length;

    const autoVoided = voidTickets.filter((t) => t.consecutiveMissed >= 3).length;

    return {
      todayMissed,
      totalMissed,
      autoVoided
    };
  },

  checkAndAutoVoid(): QueueTicket[] {
    const missedTickets = QueueRepository.listMissed();
    const voidedTickets: QueueTicket[] = [];

    for (const ticket of missedTickets) {
      if (ticket.consecutiveMissed >= 3 && ticket.status !== 'void') {
        const voided = QueueService.voidTicket(ticket.id);
        if (voided) {
          voidedTickets.push(voided);
        }
      }
    }

    return voidedTickets;
  }
};
