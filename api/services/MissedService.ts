import { QueueRepository } from '../repositories/QueueRepository';
import { QueueService } from './QueueService';
import { v4 as uuidv4 } from 'uuid';
import type { QueueTicket } from '../../shared/types';

export const MissedService = {
  getMissedTickets(): QueueTicket[] {
    return QueueRepository.listMissed();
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
