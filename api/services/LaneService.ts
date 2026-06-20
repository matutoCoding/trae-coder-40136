import { LaneRepository } from '../repositories/LaneRepository';
import { QueueRepository } from '../repositories/QueueRepository';
import { v4 as uuidv4 } from 'uuid';
import type {
  InspectionLane,
  InspectionItem,
  LaneStatus,
  LaneType,
  QueueTicket
} from '../../shared/types';

export const LaneService = {
  getAllLanes(): InspectionLane[] {
    return LaneRepository.list();
  },

  getLaneById(id: string): InspectionLane | null {
    return LaneRepository.findById(id);
  },

  createLane(
    name: string,
    code: string,
    type: LaneType,
    status: LaneStatus = 'active'
  ): InspectionLane {
    return LaneRepository.create(name, code, type, status);
  },

  updateLane(
    id: string,
    name: string,
    code: string,
    type: LaneType,
    status: LaneStatus
  ): InspectionLane | null {
    return LaneRepository.update(id, name, code, type, status);
  },

  deleteLane(id: string): boolean {
    return LaneRepository.delete(id);
  },

  addItem(
    laneId: string,
    name: string,
    code: string,
    duration: number
  ): InspectionItem {
    return LaneRepository.addItem(laneId, name, code, duration);
  },

  updateItem(
    id: string,
    name: string,
    code: string,
    duration: number
  ): InspectionItem | null {
    return LaneRepository.updateItem(id, name, code, duration);
  },

  deleteItem(id: string): boolean {
    return LaneRepository.deleteItem(id);
  },

  getAvailableLanes(): InspectionLane[] {
    const allLanes = LaneRepository.list();
    return allLanes.filter((lane) => lane.status === 'active');
  },

  getLaneStatus(): Array<{
    lane: InspectionLane;
    currentTicket: QueueTicket | null;
  }> {
    const lanes = LaneRepository.list();
    const callingTickets = QueueRepository.findByStatus('calling');
    const processingTickets = QueueRepository.listProcessing();

    return lanes.map((lane) => {
      const currentTicket =
        callingTickets.find((t) => t.assignedLaneId === lane.id) ||
        processingTickets.find((t) => t.assignedLaneId === lane.id) ||
        null;

      return {
        lane,
        currentTicket
      };
    });
  }
};
