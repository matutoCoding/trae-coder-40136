import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '..', '..', 'data', 'inspection.db');
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase() {
  const migrationPath = path.join(__dirname, '..', '..', 'migrations', '001_init.sql');
  const migrationSql = fs.readFileSync(migrationPath, 'utf-8');

  const tablesExist = db.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name='vehicles'
  `).get();

  if (!tablesExist) {
    db.exec(migrationSql);
    console.log('Database initialized with migration 001_init.sql');
  } else {
    console.log('Database already exists, skipping initialization');
  }
}

export function rowToVehicle(row: any) {
  return {
    id: row.id,
    plateNumber: row.plate_number,
    vehicleType: row.vehicle_type,
    ownerName: row.owner_name,
    phone: row.phone,
    createdAt: new Date(row.created_at)
  };
}

export function rowToQueueTicket(row: any, vehicle?: any) {
  return {
    id: row.id,
    ticketNumber: row.ticket_number,
    vehicleId: row.vehicle_id,
    vehicle: vehicle || null,
    status: row.status,
    position: row.position,
    missedCount: row.missed_count,
    consecutiveMissed: row.consecutive_missed,
    assignedLaneId: row.assigned_lane_id,
    calledAt: row.called_at ? new Date(row.called_at) : undefined,
    createdAt: new Date(row.created_at),
    completedAt: row.completed_at ? new Date(row.completed_at) : undefined
  };
}

export function rowToInspectionLane(row: any, items: any[] = []) {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    status: row.status,
    type: row.type,
    items: items.map(rowToInspectionItem),
    createdAt: new Date(row.created_at)
  };
}

export function rowToInspectionItem(row: any) {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    duration: row.duration,
    laneId: row.lane_id
  };
}

export function rowToTimeSlot(row: any, item?: any, ticket?: any) {
  return {
    id: row.id,
    laneId: row.lane_id,
    ticketId: row.ticket_id,
    itemId: row.item_id,
    item: item || undefined,
    ticket: ticket || undefined,
    startTime: new Date(row.start_time),
    endTime: new Date(row.end_time),
    isMerged: row.is_merged === 1 || row.is_merged === true,
    mergedFrom: row.merged_from ? JSON.parse(row.merged_from) : undefined,
    status: row.status
  };
}

export function rowToInspectionRecord(row: any, vehicle?: any, ticket?: any, lane?: any) {
  return {
    id: row.id,
    ticketId: row.ticket_id,
    vehicleId: row.vehicle_id,
    laneId: row.lane_id,
    result: row.result,
    inspector: row.inspector,
    inspectionDate: new Date(row.inspection_date),
    certificateNumber: row.certificate_number,
    certificateIssuedAt: row.certificate_issued_at ? new Date(row.certificate_issued_at) : undefined,
    notes: row.notes,
    vehicle: vehicle || undefined,
    ticket: ticket || undefined,
    lane: lane || undefined,
  };
}
