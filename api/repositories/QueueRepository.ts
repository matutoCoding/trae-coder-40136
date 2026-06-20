import { db, rowToQueueTicket, rowToVehicle } from '../data/database';
import { v4 as uuidv4 } from 'uuid';
import type { QueueTicket, TicketStatus } from '../../shared/types';

function findWithVehicle(id: string): QueueTicket | null {
  const row = db.prepare(`
    SELECT qt.*, v.id as v_id, v.plate_number, v.vehicle_type, v.owner_name, v.phone, v.created_at as v_created_at
    FROM queue_tickets qt
    LEFT JOIN vehicles v ON qt.vehicle_id = v.id
    WHERE qt.id = ?
  `).get(id) as any;

  if (!row) return null;

  const vehicleRow = row.v_id ? {
    id: row.v_id,
    plate_number: row.plate_number,
    vehicle_type: row.vehicle_type,
    owner_name: row.owner_name,
    phone: row.phone,
    created_at: row.v_created_at
  } : undefined;

  const vehicle = vehicleRow ? rowToVehicle(vehicleRow) : undefined;
  return rowToQueueTicket(row, vehicle);
}

export const QueueRepository = {
  createTicket(vehicleId: string, ticketNumber: string, position: number): QueueTicket {
    const id = uuidv4();
    const now = new Date().toISOString();
    const stmt = db.prepare(`
      INSERT INTO queue_tickets (id, vehicle_id, ticket_number, position, status, created_at)
      VALUES (?, ?, ?, ?, 'waiting', ?)
    `);
    stmt.run(id, vehicleId, ticketNumber, position, now);
    return findWithVehicle(id)!;
  },

  findById(id: string): QueueTicket | null {
    return findWithVehicle(id);
  },

  findByTicketNumber(ticketNumber: string): QueueTicket | null {
    const row = db.prepare(`
      SELECT qt.*, v.id as v_id, v.plate_number, v.vehicle_type, v.owner_name, v.phone, v.created_at as v_created_at
      FROM queue_tickets qt
      LEFT JOIN vehicles v ON qt.vehicle_id = v.id
      WHERE qt.ticket_number = ?
    `).get(ticketNumber) as any;

    if (!row) return null;

    const vehicleRow = row.v_id ? {
      id: row.v_id,
      plate_number: row.plate_number,
      vehicle_type: row.vehicle_type,
      owner_name: row.owner_name,
      phone: row.phone,
      created_at: row.v_created_at
    } : undefined;

    const vehicle = vehicleRow ? rowToVehicle(vehicleRow) : undefined;
    return rowToQueueTicket(row, vehicle);
  },

  findByStatus(status: TicketStatus): QueueTicket[] {
    const rows = db.prepare(`
      SELECT qt.*, v.id as v_id, v.plate_number, v.vehicle_type, v.owner_name, v.phone, v.created_at as v_created_at
      FROM queue_tickets qt
      LEFT JOIN vehicles v ON qt.vehicle_id = v.id
      WHERE qt.status = ?
      ORDER BY qt.position ASC
    `).all(status);

    return rows.map((row: any) => {
      const vehicleRow = row.v_id ? {
        id: row.v_id,
        plate_number: row.plate_number,
        vehicle_type: row.vehicle_type,
        owner_name: row.owner_name,
        phone: row.phone,
        created_at: row.v_created_at
      } : undefined;
      const vehicle = vehicleRow ? rowToVehicle(vehicleRow) : undefined;
      return rowToQueueTicket(row, vehicle);
    });
  },

  listWaiting(): QueueTicket[] {
    return QueueRepository.findByStatus('waiting');
  },

  listMissed(): QueueTicket[] {
    return QueueRepository.findByStatus('missed');
  },

  listProcessing(): QueueTicket[] {
    return QueueRepository.findByStatus('processing');
  },

  updateStatus(id: string, status: TicketStatus): QueueTicket | null {
    db.prepare('UPDATE queue_tickets SET status = ? WHERE id = ?').run(status, id);
    return findWithVehicle(id);
  },

  updatePosition(id: string, position: number): QueueTicket | null {
    db.prepare('UPDATE queue_tickets SET position = ? WHERE id = ?').run(position, id);
    return findWithVehicle(id);
  },

  incrementMissed(id: string): QueueTicket | null {
    db.prepare(`
      UPDATE queue_tickets 
      SET status = 'missed', 
          missed_count = missed_count + 1, 
          consecutive_missed = consecutive_missed + 1 
      WHERE id = ?
    `).run(id);
    return findWithVehicle(id);
  },

  voidTicket(id: string): QueueTicket | null {
    db.prepare("UPDATE queue_tickets SET status = 'void' WHERE id = ?").run(id);
    return findWithVehicle(id);
  },

  complete(id: string): QueueTicket | null {
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE queue_tickets 
      SET status = 'completed', 
          completed_at = ?, 
          consecutive_missed = 0 
      WHERE id = ?
    `).run(now, id);
    return findWithVehicle(id);
  },

  assignLane(id: string, laneId: string): QueueTicket | null {
    db.prepare('UPDATE queue_tickets SET assigned_lane_id = ? WHERE id = ?').run(laneId, id);
    return findWithVehicle(id);
  },

  setCalled(id: string): QueueTicket | null {
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE queue_tickets 
      SET status = 'calling', called_at = ?
      WHERE id = ?
    `).run(now, id);
    return findWithVehicle(id);
  },

  getMaxPosition(): number {
    const row = db.prepare('SELECT MAX(position) as max_pos FROM queue_tickets WHERE DATE(created_at) = DATE(?)').get(new Date().toISOString());
    return (row as any).max_pos || 0;
  },

  getTodayStats() {
    const today = new Date().toISOString().split('T')[0];
    const row = db.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'waiting' THEN 1 ELSE 0 END) as waiting,
        SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) as processing,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'missed' THEN 1 ELSE 0 END) as missed,
        SUM(CASE WHEN status = 'void' THEN 1 ELSE 0 END) as voided,
        AVG(CASE WHEN called_at IS NOT NULL THEN (JULIANDAY(called_at) - JULIANDAY(created_at)) * 1440 ELSE NULL END) as avg_wait_time
      FROM queue_tickets
      WHERE DATE(created_at) = ?
    `).get(today);

    const r = row as any;
    return {
      total: r.total || 0,
      waiting: r.waiting || 0,
      processing: r.processing || 0,
      completed: r.completed || 0,
      missed: r.missed || 0,
      voided: r.voided || 0,
      avgWaitTime: Math.round(r.avg_wait_time || 0)
    };
  }
};
