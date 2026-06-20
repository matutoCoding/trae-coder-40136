import { db, rowToInspectionRecord, rowToVehicle, rowToQueueTicket, rowToInspectionLane } from '../data/database';
import { v4 as uuidv4 } from 'uuid';
import type { InspectionRecord, InspectionResult } from '../../shared/types';

const FIND_WITH_JOIN_SQL = `
  SELECT 
    ir.*,
    v.id as v_id, v.plate_number as v_plate_number, v.vehicle_type as v_vehicle_type, 
    v.owner_name as v_owner_name, v.phone as v_phone, v.created_at as v_created_at,
    qt.id as qt_id, qt.ticket_number as qt_ticket_number, qt.vehicle_id as qt_vehicle_id,
    qt.status as qt_status, qt.position as qt_position, qt.missed_count as qt_missed_count,
    qt.consecutive_missed as qt_consecutive_missed, qt.assigned_lane_id as qt_assigned_lane_id,
    qt.called_at as qt_called_at, qt.created_at as qt_created_at, qt.completed_at as qt_completed_at,
    il.id as il_id, il.name as il_name, il.code as il_code, il.status as il_status, 
    il.type as il_type, il.created_at as il_created_at
  FROM inspection_records ir
  LEFT JOIN vehicles v ON ir.vehicle_id = v.id
  LEFT JOIN queue_tickets qt ON ir.ticket_id = qt.id
  LEFT JOIN inspection_lanes il ON ir.lane_id = il.id
`;

function rowToJoinedRecord(row: any): InspectionRecord {
  const vehicle = row.v_id ? {
    id: row.v_id,
    plateNumber: row.v_plate_number,
    vehicleType: row.v_vehicle_type,
    ownerName: row.v_owner_name,
    phone: row.v_phone,
    createdAt: new Date(row.v_created_at),
  } : undefined;

  const ticket = row.qt_id ? {
    id: row.qt_id,
    ticketNumber: row.qt_ticket_number,
    vehicleId: row.qt_vehicle_id,
    status: row.qt_status,
    position: row.qt_position,
    missedCount: row.qt_missed_count,
    consecutiveMissed: row.qt_consecutive_missed,
    assignedLaneId: row.qt_assigned_lane_id,
    calledAt: row.qt_called_at ? new Date(row.qt_called_at) : undefined,
    createdAt: new Date(row.qt_created_at),
    completedAt: row.qt_completed_at ? new Date(row.qt_completed_at) : undefined,
    vehicle: vehicle,
  } : undefined;

  const lane = row.il_id ? {
    id: row.il_id,
    name: row.il_name,
    code: row.il_code,
    status: row.il_status,
    type: row.il_type,
    createdAt: new Date(row.il_created_at),
    items: [],
  } : undefined;

  return rowToInspectionRecord(row, vehicle, ticket, lane);
}

export const RecordRepository = {
  create(ticketId: string, vehicleId: string, laneId: string, inspector: string, result: InspectionResult = 'pending'): InspectionRecord {
    const id = uuidv4();
    const now = new Date().toISOString();
    const stmt = db.prepare(`
      INSERT INTO inspection_records (id, ticket_id, vehicle_id, lane_id, inspector, result, inspection_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(id, ticketId, vehicleId, laneId, inspector, result, now);
    return RecordRepository.findById(id)!;
  },

  findById(id: string): InspectionRecord | null {
    const row = db.prepare(`${FIND_WITH_JOIN_SQL} WHERE ir.id = ?`).get(id);
    return row ? rowToJoinedRecord(row) : null;
  },

  findByTicketId(ticketId: string): InspectionRecord | null {
    const row = db.prepare(`${FIND_WITH_JOIN_SQL} WHERE ir.ticket_id = ?`).get(ticketId);
    return row ? rowToJoinedRecord(row) : null;
  },

  findByVehicleId(vehicleId: string): InspectionRecord[] {
    const rows = db.prepare(`${FIND_WITH_JOIN_SQL} WHERE ir.vehicle_id = ? ORDER BY ir.inspection_date DESC`).all(vehicleId);
    return rows.map(rowToJoinedRecord);
  },

  list(date?: Date): InspectionRecord[] {
    let query = FIND_WITH_JOIN_SQL;
    const params: any[] = [];

    if (date) {
      query += ' WHERE DATE(ir.inspection_date) = DATE(?)';
      params.push(date.toISOString());
    }
    query += ' ORDER BY ir.inspection_date DESC';

    const rows = db.prepare(query).all(...params);
    return rows.map(rowToJoinedRecord);
  },

  updateResult(id: string, result: InspectionResult, notes?: string): InspectionRecord | null {
    db.prepare(`
      UPDATE inspection_records 
      SET result = ?, notes = ? 
      WHERE id = ?
    `).run(result, notes ?? null, id);
    return RecordRepository.findById(id);
  },

  issueCertificate(id: string, certificateNumber: string, notes?: string): InspectionRecord | null {
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE inspection_records 
      SET certificate_number = ?, certificate_issued_at = ?, notes = COALESCE(?, notes)
      WHERE id = ?
    `).run(certificateNumber, now, notes ?? null, id);
    return RecordRepository.findById(id);
  },

  getDailyStats(date: Date) {
    const dateStr = date.toISOString().split('T')[0];
    const row = db.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN result = 'pass' THEN 1 ELSE 0 END) as passed,
        SUM(CASE WHEN result = 'fail' THEN 1 ELSE 0 END) as failed,
        SUM(CASE WHEN result = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN certificate_number IS NOT NULL THEN 1 ELSE 0 END) as certified,
        AVG(CASE WHEN result IN ('pass', 'fail') THEN (JULIANDAY(certificate_issued_at) - JULIANDAY(inspection_date)) * 1440 ELSE NULL END) as avg_process_time
      FROM inspection_records
      WHERE DATE(inspection_date) = ?
    `).get(dateStr);

    const r = row as any;
    const total = r.total || 0;
    return {
      date: dateStr,
      total,
      passed: r.passed || 0,
      failed: r.failed || 0,
      pending: r.pending || 0,
      certified: r.certified || 0,
      passRate: total > 0 ? Math.round(((r.passed || 0) / total) * 100) : 0,
      avgProcessTime: Math.round(r.avg_process_time || 0),
    };
  },
};
