import { db, rowToInspectionRecord } from '../data/database';
import { v4 as uuidv4 } from 'uuid';
import type { InspectionRecord, InspectionResult } from '../../shared/types';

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
    const row = db.prepare('SELECT * FROM inspection_records WHERE id = ?').get(id);
    return row ? rowToInspectionRecord(row) : null;
  },

  findByTicketId(ticketId: string): InspectionRecord | null {
    const row = db.prepare('SELECT * FROM inspection_records WHERE ticket_id = ?').get(ticketId);
    return row ? rowToInspectionRecord(row) : null;
  },

  findByVehicleId(vehicleId: string): InspectionRecord[] {
    const rows = db.prepare('SELECT * FROM inspection_records WHERE vehicle_id = ? ORDER BY inspection_date DESC').all(vehicleId);
    return rows.map(rowToInspectionRecord);
  },

  list(date?: Date): InspectionRecord[] {
    let query = 'SELECT * FROM inspection_records';
    const params: any[] = [];

    if (date) {
      query += ' WHERE DATE(inspection_date) = DATE(?)';
      params.push(date.toISOString());
    }
    query += ' ORDER BY inspection_date DESC';

    const rows = db.prepare(query).all(...params);
    return rows.map(rowToInspectionRecord);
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
      SET certificate_number = ?, certificate_issued_at = ?, notes = ? 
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
      avgProcessTime: Math.round(r.avg_process_time || 0)
    };
  }
};
