import { db, rowToVehicle } from '../data/database';
import { v4 as uuidv4 } from 'uuid';
import type { Vehicle, VehicleType } from '../../shared/types';

export const VehicleRepository = {
  create(plateNumber: string, vehicleType: VehicleType, ownerName?: string, phone?: string): Vehicle {
    const id = uuidv4();
    const now = new Date().toISOString();
    const stmt = db.prepare(`
      INSERT INTO vehicles (id, plate_number, vehicle_type, owner_name, phone, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(id, plateNumber, vehicleType, ownerName ?? null, phone ?? null, now);
    return VehicleRepository.findById(id)!;
  },

  findById(id: string): Vehicle | null {
    const row = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(id);
    return row ? rowToVehicle(row) : null;
  },

  findByPlateNumber(plateNumber: string): Vehicle | null {
    const row = db.prepare('SELECT * FROM vehicles WHERE plate_number = ?').get(plateNumber);
    return row ? rowToVehicle(row) : null;
  },

  list(): Vehicle[] {
    const rows = db.prepare('SELECT * FROM vehicles ORDER BY created_at DESC').all();
    return rows.map(rowToVehicle);
  }
};
