import { db, rowToInspectionLane, rowToInspectionItem } from '../data/database';
import { v4 as uuidv4 } from 'uuid';
import type { InspectionLane, InspectionItem, LaneStatus, LaneType } from '../../shared/types';

function findLaneWithItems(id: string): InspectionLane | null {
  const laneRow = db.prepare('SELECT * FROM inspection_lanes WHERE id = ?').get(id);
  if (!laneRow) return null;

  const itemRows = db.prepare('SELECT * FROM inspection_items WHERE lane_id = ? ORDER BY code ASC').all(id);
  return rowToInspectionLane(laneRow, itemRows as any[]);
}

export const LaneRepository = {
  create(name: string, code: string, type: LaneType, status: LaneStatus = 'active'): InspectionLane {
    const id = uuidv4();
    const now = new Date().toISOString();
    const stmt = db.prepare(`
      INSERT INTO inspection_lanes (id, name, code, type, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(id, name, code, type, status, now);
    return findLaneWithItems(id)!;
  },

  findById(id: string): InspectionLane | null {
    return findLaneWithItems(id);
  },

  findByCode(code: string): InspectionLane | null {
    const laneRow = db.prepare('SELECT * FROM inspection_lanes WHERE code = ?').get(code);
    if (!laneRow) return null;

    const itemRows = db.prepare('SELECT * FROM inspection_items WHERE lane_id = ? ORDER BY code ASC').all((laneRow as any).id);
    return rowToInspectionLane(laneRow, itemRows as any[]);
  },

  list(): InspectionLane[] {
    const laneRows = db.prepare('SELECT * FROM inspection_lanes ORDER BY code ASC').all();
    return laneRows.map((laneRow: any) => {
      const itemRows = db.prepare('SELECT * FROM inspection_items WHERE lane_id = ? ORDER BY code ASC').all(laneRow.id);
      return rowToInspectionLane(laneRow, itemRows as any[]);
    });
  },

  update(id: string, name: string, code: string, type: LaneType, status: LaneStatus): InspectionLane | null {
    db.prepare(`
      UPDATE inspection_lanes 
      SET name = ?, code = ?, type = ?, status = ? 
      WHERE id = ?
    `).run(name, code, type, status, id);
    return findLaneWithItems(id);
  },

  delete(id: string): boolean {
    const result = db.prepare('DELETE FROM inspection_lanes WHERE id = ?').run(id);
    return result.changes > 0;
  },

  addItem(laneId: string, name: string, code: string, duration: number): InspectionItem {
    const id = uuidv4();
    const stmt = db.prepare(`
      INSERT INTO inspection_items (id, name, code, duration, lane_id)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(id, name, code, duration, laneId);
    const row = db.prepare('SELECT * FROM inspection_items WHERE id = ?').get(id);
    return rowToInspectionItem(row);
  },

  updateItem(id: string, name: string, code: string, duration: number): InspectionItem | null {
    db.prepare(`
      UPDATE inspection_items 
      SET name = ?, code = ?, duration = ? 
      WHERE id = ?
    `).run(name, code, duration, id);
    const row = db.prepare('SELECT * FROM inspection_items WHERE id = ?').get(id);
    return row ? rowToInspectionItem(row) : null;
  },

  deleteItem(id: string): boolean {
    const result = db.prepare('DELETE FROM inspection_items WHERE id = ?').run(id);
    return result.changes > 0;
  },

  getItemsByLaneId(laneId: string): InspectionItem[] {
    const rows = db.prepare('SELECT * FROM inspection_items WHERE lane_id = ? ORDER BY code ASC').all(laneId);
    return rows.map(rowToInspectionItem);
  }
};
