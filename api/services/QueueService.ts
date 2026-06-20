import { QueueRepository } from '../repositories/QueueRepository';
import { VehicleRepository } from '../repositories/VehicleRepository';
import { RecordRepository } from '../repositories/RecordRepository';
import { v4 as uuidv4 } from 'uuid';
import type { QueueTicket, VehicleType, InspectionResult, Vehicle } from '../../shared/types';

export const QueueService = {
  createTicket(plateNumber: string, vehicleType: VehicleType, ownerName?: string, phone?: string): QueueTicket {
    let vehicle = VehicleRepository.findByPlateNumber(plateNumber);
    if (!vehicle) {
      vehicle = VehicleRepository.create(plateNumber, vehicleType, ownerName, phone);
    }

    const maxPosition = QueueRepository.getMaxPosition();
    const position = maxPosition + 1;
    const ticketNumber = `A${String(position).padStart(3, '0')}`;

    return QueueRepository.createTicket(vehicle.id, ticketNumber, position);
  },

  getQueue(): QueueTicket[] {
    return QueueRepository.listWaiting();
  },

  getCurrentCalling(): QueueTicket | null {
    const callingTickets = QueueRepository.findByStatus('calling');
    return callingTickets.length > 0 ? callingTickets[0] : null;
  },

  callNext(laneId: string): QueueTicket | null {
    const waitingTickets = QueueRepository.listWaiting();
    if (waitingTickets.length === 0) {
      return null;
    }

    const ticket = waitingTickets[0];
    QueueRepository.assignLane(ticket.id, laneId);
    return QueueRepository.setCalled(ticket.id);
  },

  recall(ticketId: string): QueueTicket | null {
    return QueueRepository.setCalled(ticketId);
  },

  markMissed(ticketId: string): QueueTicket | null {
    const ticket = QueueRepository.incrementMissed(ticketId);
    if (!ticket) return null;

    if (ticket.consecutiveMissed >= 3) {
      return QueueRepository.voidTicket(ticketId);
    }

    const maxPosition = QueueRepository.getMaxPosition();
    QueueRepository.updatePosition(ticketId, maxPosition + 1);
    return QueueRepository.updateStatus(ticketId, 'waiting');
  },

  requeueMissed(ticketId: string): QueueTicket | null {
    const maxPosition = QueueRepository.getMaxPosition();
    QueueRepository.updatePosition(ticketId, maxPosition + 1);
    return QueueRepository.updateStatus(ticketId, 'waiting');
  },

  voidTicket(ticketId: string): QueueTicket | null {
    return QueueRepository.voidTicket(ticketId);
  },

  completeInspection(
    ticketId: string,
    result: InspectionResult,
    inspector: string,
    notes?: string
  ): { ticket: QueueTicket | null; record: any; shouldRequeue?: boolean } {
    const ticket = QueueRepository.findById(ticketId);
    if (!ticket) {
      throw new Error('Ticket not found');
    }

    const record = RecordRepository.create(
      ticketId,
      ticket.vehicleId,
      ticket.assignedLaneId!,
      inspector,
      result
    );

    RecordRepository.updateResult(record.id, result, notes);

    const completedTicket = QueueRepository.complete(ticketId);

    if (result === 'fail') {
      return { ticket: completedTicket, record, shouldRequeue: true };
    }

    return { ticket: completedTicket, record, shouldRequeue: false };
  },

  getProcessingTickets(): QueueTicket[] {
    return QueueRepository.listProcessing();
  }
};
