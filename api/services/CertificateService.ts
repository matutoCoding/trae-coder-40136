import { RecordRepository } from '../repositories/RecordRepository';
import { VehicleRepository } from '../repositories/VehicleRepository';
import { v4 as uuidv4 } from 'uuid';
import type { InspectionRecord } from '../../shared/types';

export const CertificateService = {
  getRecords(date?: Date): InspectionRecord[] {
    return RecordRepository.list(date);
  },

  getRecordById(id: string): InspectionRecord | null {
    return RecordRepository.findById(id);
  },

  getRecordsByVehicle(plateNumber: string): InspectionRecord[] {
    const vehicle = VehicleRepository.findByPlateNumber(plateNumber);
    if (!vehicle) {
      return [];
    }
    return RecordRepository.findByVehicleId(vehicle.id);
  },

  issueCertificate(
    recordId: string,
    certificateNumber: string,
    notes?: string
  ): InspectionRecord | null {
    const record = RecordRepository.findById(recordId);
    if (!record) {
      throw new Error('Record not found');
    }

    if (record.result !== 'pass') {
      throw new Error('Cannot issue certificate for non-passing inspection');
    }

    if (record.certificateNumber) {
      throw new Error('Certificate already issued for this record');
    }

    const allRecords = RecordRepository.list();
    const existingCertificate = allRecords.find(
      (r) => r.certificateNumber === certificateNumber
    );
    if (existingCertificate) {
      throw new Error('Certificate number already exists');
    }

    return RecordRepository.issueCertificate(recordId, certificateNumber, notes);
  },

  getPendingCertificates(): InspectionRecord[] {
    const allRecords = RecordRepository.list();
    return allRecords.filter(
      (r) => r.result === 'pass' && !r.certificateNumber
    );
  },

  getCertificateHistory(): InspectionRecord[] {
    const allRecords = RecordRepository.list();
    return allRecords.filter((r) => r.certificateNumber !== null && r.certificateNumber !== undefined);
  },

  validateCertificate(
    certificateNumber: string
  ): { valid: boolean; record?: InspectionRecord } {
    const allRecords = RecordRepository.list();
    const record = allRecords.find(
      (r) => r.certificateNumber === certificateNumber
    );

    if (!record) {
      return { valid: false };
    }

    return {
      valid: true,
      record
    };
  }
};
