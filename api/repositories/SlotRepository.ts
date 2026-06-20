import { db, rowToTimeSlot, rowToInspectionItem, rowToQueueTicket } from '../data/database';
import { v4 as uuidv4 } from 'uuid';
import type { TimeSlot, SlotStatus } from '../../shared/types';

function findSlotWithRelations(id: string): TimeSlot | null {
  const row = db.prepare(`
    SELECT ts.*, 
           ii.id as ii_id, ii.name as ii_name, ii.code as ii_code, ii.duration as ii_duration, ii.lane_id as ii_lane_id,
           qt.id as qt_id, qt.ticket_number, qt.vehicle_id, qt.status as qt_status, qt.position, qt.missed_count, 
           qt.consecutive_missed, qt.assigned_lane_id, qt.called_at, qt.created_at as qt_created_at, qt.completed_at
    FROM time_slots ts
    LEFT JOIN inspection_items ii ON ts.item_id = ii.id
    LEFT JOIN queue_tickets qt ON ts.ticket_id = qt.id
    WHERE ts.id = ?
  `).get(id) as any;

  if (!row) return null;

  const itemRow = row.ii_id ? {
    id: row.ii_id,
    name: row.ii_name,
    code: row.ii_code,
    duration: row.ii_duration,
    lane_id: row.ii_lane_id
  } : undefined;

  const ticketRow = row.qt_id ? {
    id: row.qt_id,
    ticket_number: row.ticket_number,
    vehicle_id: row.vehicle_id,
    status: row.qt_status,
    position: row.position,
    missed_count: row.missed_count,
    consecutive_missed: row.consecutive_missed,
    assigned_lane_id: row.assigned_lane_id,
    called_at: row.called_at,
    created_at: row.qt_created_at,
    completed_at: row.completed_at
  } : undefined;

  const item = itemRow ? rowToInspectionItem(itemRow) : undefined;
  const ticket = ticketRow ? rowToQueueTicket(ticketRow) : undefined;
  return rowToTimeSlot(row, item, ticket);
}

export const SlotRepository = {
  create(
    laneId: string,
    ticketId: string,
    itemId: string,
    startTime: Date,
    endTime: Date,
    isMerged: boolean = false,
    mergedFrom?: string[]
  ): TimeSlot {
    const id = uuidv4();
    const stmt = db.prepare(`
      INSERT INTO time_slots (id, lane_id, ticket_id, item_id, start_time, end_time, is_merged, merged_from, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'scheduled')
    `);
    stmt.run(
      id,
      laneId,
      ticketId,
      itemId,
      startTime.toISOString(),
      endTime.toISOString(),
      isMerged ? 1 : 0,
      mergedFrom ? JSON.stringify(mergedFrom) : null
    );
    return findSlotWithRelations(id)!;
  },

  findById(id: string): TimeSlot | null {
    return findSlotWithRelations(id);
  },

  findByLaneId(laneId: string, date?: Date): TimeSlot[] {
    let query = `
      SELECT ts.*, 
             ii.id as ii_id, ii.name as ii_name, ii.code as ii_code, ii.duration as ii_duration, ii.lane_id as ii_lane_id,
             qt.id as qt_id, qt.ticket_number, qt.vehicle_id, qt.status as qt_status, qt.position, qt.missed_count, 
             qt.consecutive_missed, qt.assigned_lane_id, qt.called_at, qt.created_at as qt_created_at, qt.completed_at
      FROM time_slots ts
      LEFT JOIN inspection_items ii ON ts.item_id = ii.id
      LEFT JOIN queue_tickets qt ON ts.ticket_id = qt.id
      WHERE ts.lane_id = ?
        AND ts.status != 'cancelled'
    `;
    const params: any[] = [laneId];

    if (date) {
      query += ' AND DATE(ts.start_time) = DATE(?)';
      params.push(date.toISOString());
    }
    query += ' ORDER BY ts.start_time ASC';

    const rows = db.prepare(query).all(...params) as any[];
    return rows.map((row) => {
      const itemRow = row.ii_id ? {
        id: row.ii_id,
        name: row.ii_name,
        code: row.ii_code,
        duration: row.ii_duration,
        lane_id: row.ii_lane_id
      } : undefined;

      const ticketRow = row.qt_id ? {
        id: row.qt_id,
        ticket_number: row.ticket_number,
        vehicle_id: row.vehicle_id,
        status: row.qt_status,
        position: row.position,
        missed_count: row.missed_count,
        consecutive_missed: row.consecutive_missed,
        assigned_lane_id: row.assigned_lane_id,
        called_at: row.called_at,
        created_at: row.qt_created_at,
        completed_at: row.completed_at
      } : undefined;

      const item = itemRow ? rowToInspectionItem(itemRow) : undefined;
      const ticket = ticketRow ? rowToQueueTicket(ticketRow) : undefined;
      return rowToTimeSlot(row, item, ticket);
    });
  },

  findByTicketId(ticketId: string): TimeSlot[] {
    const rows = db.prepare(`
      SELECT ts.*, 
             ii.id as ii_id, ii.name as ii_name, ii.code as ii_code, ii.duration as ii_duration, ii.lane_id as ii_lane_id,
             qt.id as qt_id, qt.ticket_number, qt.vehicle_id, qt.status as qt_status, qt.position, qt.missed_count, 
             qt.consecutive_missed, qt.assigned_lane_id, qt.called_at, qt.created_at as qt_created_at, qt.completed_at
      FROM time_slots ts
      LEFT JOIN inspection_items ii ON ts.item_id = ii.id
      LEFT JOIN queue_tickets qt ON ts.ticket_id = qt.id
      WHERE ts.ticket_id = ?
        AND ts.status != 'cancelled'
      ORDER BY ts.start_time ASC
    `).all(ticketId);

    return rows.map((row: any) => {
      const itemRow = row.ii_id ? {
        id: row.ii_id,
        name: row.ii_name,
        code: row.ii_code,
        duration: row.ii_duration,
        lane_id: row.ii_lane_id
      } : undefined;

      const ticketRow = row.qt_id ? {
        id: row.qt_id,
        ticket_number: row.ticket_number,
        vehicle_id: row.vehicle_id,
        status: row.qt_status,
        position: row.position,
        missed_count: row.missed_count,
        consecutive_missed: row.consecutive_missed,
        assigned_lane_id: row.assigned_lane_id,
        called_at: row.called_at,
        created_at: row.qt_created_at,
        completed_at: row.completed_at
      } : undefined;

      const item = itemRow ? rowToInspectionItem(itemRow) : undefined;
      const ticket = ticketRow ? rowToQueueTicket(ticketRow) : undefined;
      return rowToTimeSlot(row, item, ticket);
    });
  },

  findByLaneAndTimeRange(laneId: string, startTime: Date, endTime: Date): TimeSlot[] {
    const rows = db.prepare(`
      SELECT ts.*, 
             ii.id as ii_id, ii.name as ii_name, ii.code as ii_code, ii.duration as ii_duration, ii.lane_id as ii_lane_id,
             qt.id as qt_id, qt.ticket_number, qt.vehicle_id, qt.status as qt_status, qt.position, qt.missed_count, 
             qt.consecutive_missed, qt.assigned_lane_id, qt.called_at, qt.created_at as qt_created_at, qt.completed_at
      FROM time_slots ts
      LEFT JOIN inspection_items ii ON ts.item_id = ii.id
      LEFT JOIN queue_tickets qt ON ts.ticket_id = qt.id
      WHERE ts.lane_id = ? 
        AND ts.start_time < ? 
        AND ts.end_time > ?
        AND ts.status != 'cancelled'
      ORDER BY ts.start_time ASC
    `).all(laneId, endTime.toISOString(), startTime.toISOString());

    return rows.map((row: any) => {
      const itemRow = row.ii_id ? {
        id: row.ii_id,
        name: row.ii_name,
        code: row.ii_code,
        duration: row.ii_duration,
        lane_id: row.ii_lane_id
      } : undefined;

      const ticketRow = row.qt_id ? {
        id: row.qt_id,
        ticket_number: row.ticket_number,
        vehicle_id: row.vehicle_id,
        status: row.qt_status,
        position: row.position,
        missed_count: row.missed_count,
        consecutive_missed: row.consecutive_missed,
        assigned_lane_id: row.assigned_lane_id,
        called_at: row.called_at,
        created_at: row.qt_created_at,
        completed_at: row.completed_at
      } : undefined;

      const item = itemRow ? rowToInspectionItem(itemRow) : undefined;
      const ticket = ticketRow ? rowToQueueTicket(ticketRow) : undefined;
      return rowToTimeSlot(row, item, ticket);
    });
  },

  updateStatus(id: string, status: SlotStatus): TimeSlot | null {
    db.prepare('UPDATE time_slots SET status = ? WHERE id = ?').run(status, id);
    return findSlotWithRelations(id);
  },

  mergeSlots(slotIds: string[], newStartTime: Date, newEndTime: Date): TimeSlot | null {
    if (slotIds.length < 2) return null;

    const slots = slotIds.map(id => findSlotWithRelations(id)).filter(s => s !== null) as TimeSlot[];
    if (slots.length !== slotIds.length) return null;

    const firstSlot = slots[0];
    const itemIds = [...new Set(slots.map(s => s.itemId))];

    const tx = db.transaction(() => {
      for (const id of slotIds) {
        db.prepare('UPDATE time_slots SET status = ? WHERE id = ?').run('cancelled', id);
      }

      const newId = uuidv4();
      const stmt = db.prepare(`
        INSERT INTO time_slots (id, lane_id, ticket_id, item_id, start_time, end_time, is_merged, merged_from, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'scheduled')
      `);
      stmt.run(
        newId,
        firstSlot.laneId,
        firstSlot.ticketId,
        itemIds[0],
        newStartTime.toISOString(),
        newEndTime.toISOString(),
        1,
        JSON.stringify(slotIds)
      );
      return newId;
    });

    const newId = tx();
    return findSlotWithRelations(newId);
  },

  splitSlot(slotId: string, splitPoints: Date[]): TimeSlot[] | null {
    const slot = findSlotWithRelations(slotId);
    if (!slot) return null;

    const sortedPoints = [...splitPoints].sort((a, b) => a.getTime() - b.getTime());

    const validPoints = sortedPoints.filter(
      p => p.getTime() > slot.startTime.getTime() && p.getTime() < slot.endTime.getTime()
    );

    if (validPoints.length === 0) return null;

    const segments: Array<{ start: Date; end: Date }> = [];
    let currentStart = slot.startTime;

    for (const point of validPoints) {
      segments.push({ start: currentStart, end: point });
      currentStart = point;
    }
    segments.push({ start: currentStart, end: slot.endTime });

    const tx = db.transaction(() => {
      db.prepare('DELETE FROM time_slots WHERE id = ?').run(slotId);

      const newSlotIds: string[] = [];
      for (const seg of segments) {
        const newId = uuidv4();
        db.prepare(`
          INSERT INTO time_slots (id, lane_id, ticket_id, item_id, start_time, end_time, is_merged, merged_from, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          newId,
          slot.laneId,
          slot.ticketId,
          slot.itemId,
          seg.start.toISOString(),
          seg.end.toISOString(),
          0,
          null,
          slot.status
        );
        newSlotIds.push(newId);
      }
      return newSlotIds;
    });

    const newIds = tx();
    return newIds.map(id => findSlotWithRelations(id)!).filter(s => s !== null);
  },

  cancelSlot(id: string): TimeSlot | null {
    db.prepare("UPDATE time_slots SET status = 'cancelled' WHERE id = ?").run(id);
    return findSlotWithRelations(id);
  },

  splitAndRecoverMergedSlot(mergedSlotId: string, mergedFromIds: string[]): TimeSlot[] | null {
    const tx = db.transaction(() => {
      const result: TimeSlot[] = [];

      for (const originalId of mergedFromIds) {
        db.prepare("UPDATE time_slots SET status = 'scheduled' WHERE id = ?").run(originalId);
        const recovered = findSlotWithRelations(originalId);
        if (recovered) {
          result.push(recovered);
        }
      }

      db.prepare('DELETE FROM time_slots WHERE id = ?').run(mergedSlotId);

      return result.sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
    });

    try {
      return tx();
    } catch (e) {
      return null;
    }
  },

  cancelMergedSlot(mergedSlotId: string, mergedFromIds: string[]): TimeSlot | null {
    const tx = db.transaction(() => {
      for (const originalId of mergedFromIds) {
        db.prepare("UPDATE time_slots SET status = 'cancelled' WHERE id = ?").run(originalId);
      }
      db.prepare('DELETE FROM time_slots WHERE id = ?').run(mergedSlotId);
      return null;
    });

    try {
      tx();
      return findSlotWithRelations(mergedFromIds[0]) || null;
    } catch (e) {
      return null;
    }
  }
};
