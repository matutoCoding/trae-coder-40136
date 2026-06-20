import { SlotRepository } from '../repositories/SlotRepository';
import { LaneRepository } from '../repositories/LaneRepository';
import { v4 as uuidv4 } from 'uuid';
import type { TimeSlot, InspectionItem } from '../../shared/types';

export const SlotService = {
  getSlotsByLane(laneId: string, date?: Date): TimeSlot[] {
    return SlotRepository.findByLaneId(laneId, date);
  },

  getSlotsByTicket(ticketId: string): TimeSlot[] {
    return SlotRepository.findByTicketId(ticketId);
  },

  assignSlots(
    ticketId: string,
    laneId: string,
    itemIds: string[],
    startTime: Date
  ): TimeSlot[] {
    const lane = LaneRepository.findById(laneId);
    if (!lane) {
      throw new Error('Lane not found');
    }

    const items = lane.items.filter((item) => itemIds.includes(item.id));
    if (items.length !== itemIds.length) {
      throw new Error('Some items not found in lane');
    }

    const sortedItems = [...items].sort((a, b) => a.code.localeCompare(b.code));

    const slots: TimeSlot[] = [];
    let currentStartTime = new Date(startTime);

    for (const item of sortedItems) {
      const endTime = new Date(currentStartTime.getTime() + item.duration * 60000);

      const conflicts = SlotRepository.findByLaneAndTimeRange(
        laneId,
        currentStartTime,
        endTime
      );

      if (conflicts.length > 0) {
        throw new Error(`Time conflict for item ${item.name}`);
      }

      const slot = SlotRepository.create(
        laneId,
        ticketId,
        item.id,
        currentStartTime,
        endTime
      );

      slots.push(slot);
      currentStartTime = new Date(endTime);
    }

    return SlotService.autoMergeConsecutiveSlots(ticketId);
  },

  mergeSlots(slotIds: string[]): TimeSlot | null {
    if (slotIds.length < 2) {
      throw new Error('At least 2 slots required for merging');
    }

    const slots = slotIds
      .map((id) => SlotRepository.findById(id))
      .filter((s): s is TimeSlot => s !== null);

    if (slots.length !== slotIds.length) {
      throw new Error('Some slots not found');
    }

    const ticketId = slots[0].ticketId;
    const laneId = slots[0].laneId;

    if (!slots.every((s) => s.ticketId === ticketId && s.laneId === laneId)) {
      throw new Error('All slots must belong to the same ticket and lane');
    }

    const sortedSlots = [...slots].sort(
      (a, b) => a.startTime.getTime() - b.startTime.getTime()
    );

    for (let i = 1; i < sortedSlots.length; i++) {
      if (
        sortedSlots[i].startTime.getTime() !==
        sortedSlots[i - 1].endTime.getTime()
      ) {
        throw new Error('Slots are not consecutive');
      }
    }

    const newStartTime = sortedSlots[0].startTime;
    const newEndTime = sortedSlots[sortedSlots.length - 1].endTime;

    return SlotRepository.mergeSlots(slotIds, newStartTime, newEndTime);
  },

  splitSlot(slotId: string): TimeSlot[] | null {
    const slot = SlotRepository.findById(slotId);
    if (!slot) {
      throw new Error('Slot not found');
    }

    if (!slot.isMerged || !slot.mergedFrom || slot.mergedFrom.length < 2) {
      throw new Error('Slot is not a merged slot');
    }

    const originalSlots = slot.mergedFrom
      .map((id) => SlotRepository.findById(id))
      .filter((s): s is TimeSlot => s !== null);

    const result: TimeSlot[] = [];

    for (const originalSlot of originalSlots) {
      const newSlot = SlotRepository.create(
        originalSlot.laneId,
        originalSlot.ticketId,
        originalSlot.itemId,
        originalSlot.startTime,
        originalSlot.endTime,
        false,
        undefined
      );
      result.push(newSlot);
    }

    SlotRepository.cancelSlot(slotId);

    return result;
  },

  cancelSlot(slotId: string, reason?: string): TimeSlot | null {
    const slot = SlotRepository.findById(slotId);
    if (!slot) {
      throw new Error('Slot not found');
    }

    if (slot.isMerged && slot.mergedFrom) {
      const splitSlots = SlotService.splitSlot(slotId);
      if (splitSlots) {
        for (const s of splitSlots) {
          SlotRepository.cancelSlot(s.id);
        }
      }
      return SlotRepository.findById(slotId);
    }

    return SlotRepository.cancelSlot(slotId);
  },

  getAvailableSlots(
    laneId: string,
    date: Date
  ): Array<{ startTime: Date; endTime: Date }> {
    const workStart = new Date(date);
    workStart.setHours(9, 0, 0, 0);

    const workEnd = new Date(date);
    workEnd.setHours(18, 0, 0, 0);

    const occupiedSlots = SlotRepository.findByLaneId(laneId, date).filter(
      (s) => s.status !== 'cancelled'
    );

    const sortedOccupied = [...occupiedSlots].sort(
      (a, b) => a.startTime.getTime() - b.startTime.getTime()
    );

    const available: Array<{ startTime: Date; endTime: Date }> = [];
    let currentTime = new Date(workStart);

    for (const slot of sortedOccupied) {
      if (slot.startTime.getTime() > currentTime.getTime()) {
        available.push({
          startTime: new Date(currentTime),
          endTime: new Date(slot.startTime)
        });
      }
      currentTime = new Date(
        Math.max(currentTime.getTime(), slot.endTime.getTime())
      );
    }

    if (currentTime.getTime() < workEnd.getTime()) {
      available.push({
        startTime: new Date(currentTime),
        endTime: new Date(workEnd)
      });
    }

    return available;
  },

  autoMergeConsecutiveSlots(ticketId: string): TimeSlot[] {
    const slots = SlotRepository.findByTicketId(ticketId).filter(
      (s) => s.status === 'scheduled' && !s.isMerged
    );

    if (slots.length < 2) {
      return slots;
    }

    const sortedSlots = [...slots].sort(
      (a, b) => a.startTime.getTime() - b.startTime.getTime()
    );

    const resultSlots: TimeSlot[] = [];
    let currentGroup: TimeSlot[] = [sortedSlots[0]];

    for (let i = 1; i < sortedSlots.length; i++) {
      const current = sortedSlots[i];
      const lastInGroup = currentGroup[currentGroup.length - 1];

      if (
        current.laneId === lastInGroup.laneId &&
        current.startTime.getTime() === lastInGroup.endTime.getTime()
      ) {
        currentGroup.push(current);
      } else {
        if (currentGroup.length >= 2) {
          const merged = SlotService.mergeSlots(currentGroup.map((s) => s.id));
          if (merged) {
            resultSlots.push(merged);
          }
        } else {
          resultSlots.push(...currentGroup);
        }
        currentGroup = [current];
      }
    }

    if (currentGroup.length >= 2) {
      const merged = SlotService.mergeSlots(currentGroup.map((s) => s.id));
      if (merged) {
        resultSlots.push(merged);
      }
    } else {
      resultSlots.push(...currentGroup);
    }

    return resultSlots;
  }
};
