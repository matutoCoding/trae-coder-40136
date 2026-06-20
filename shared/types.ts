export type VehicleType = 'car' | 'truck' | 'motorcycle' | 'bus';
export type TicketStatus = 'waiting' | 'calling' | 'processing' | 'missed' | 'completed' | 'void';
export type LaneStatus = 'active' | 'inactive' | 'maintenance';
export type LaneType = 'comprehensive' | 'safety' | 'emission';
export type SlotStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export type InspectionResult = 'pass' | 'fail' | 'pending';

export interface Vehicle {
  id: string;
  plateNumber: string;
  vehicleType: VehicleType;
  ownerName?: string;
  phone?: string;
  createdAt: Date;
}

export interface QueueTicket {
  id: string;
  ticketNumber: string;
  vehicleId: string;
  vehicle: Vehicle;
  status: TicketStatus;
  position: number;
  missedCount: number;
  consecutiveMissed: number;
  assignedLaneId?: string;
  calledAt?: Date;
  createdAt: Date;
  completedAt?: Date;
}

export interface InspectionLane {
  id: string;
  name: string;
  code: string;
  status: LaneStatus;
  type: LaneType;
  items: InspectionItem[];
  createdAt: Date;
}

export interface InspectionItem {
  id: string;
  name: string;
  code: string;
  duration: number;
  laneId: string;
}

export interface TimeSlot {
  id: string;
  laneId: string;
  ticketId: string;
  itemId: string;
  item?: InspectionItem;
  ticket?: QueueTicket;
  startTime: Date;
  endTime: Date;
  isMerged: boolean;
  mergedFrom?: string[];
  status: SlotStatus;
}

export interface InspectionRecord {
  id: string;
  ticketId: string;
  vehicleId: string;
  laneId: string;
  result: InspectionResult;
  inspector: string;
  inspectionDate: Date;
  certificateNumber?: string;
  certificateIssuedAt?: Date;
  notes?: string;
  vehicle?: Vehicle;
  ticket?: QueueTicket;
  lane?: InspectionLane;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface CreateTicketRequest {
  plateNumber: string;
  vehicleType: VehicleType;
  ownerName?: string;
  phone?: string;
}

export interface CallNextRequest {
  laneId: string;
}

export interface AssignSlotRequest {
  ticketId: string;
  laneId: string;
  itemIds: string[];
  startTime: string;
}

export interface MergeSlotsRequest {
  slotIds: string[];
}

export interface SplitSlotRequest {
  slotId: string;
}

export interface CancelSlotRequest {
  slotId: string;
  reason?: string;
}

export interface IssueCertificateRequest {
  recordId: string;
  certificateNumber: string;
  notes?: string;
}

export interface CompleteInspectionRequest {
  ticketId: string;
  result: InspectionResult;
  inspector: string;
  notes?: string;
}

export interface CreateLaneRequest {
  name: string;
  code: string;
  type: LaneType;
  status?: LaneStatus;
}

export interface CreateItemRequest {
  name: string;
  code: string;
  duration: number;
}

export interface DailyStats {
  date: string;
  totalTickets: number;
  completedTickets: number;
  missedTickets: number;
  voidedTickets: number;
  passRate: number;
  avgWaitTime: number;
}

export interface StatsData {
  today: {
    waiting: number;
    processing: number;
    completed: number;
    missed: number;
    avgWaitTime: number;
  };
  lanes: Array<{
    id: string;
    name: string;
    status: LaneStatus;
    currentTicket?: QueueTicket;
    todayCompleted: number;
  }>;
  weekly: DailyStats[];
}

export interface MissedStats {
  todayMissed: number;
  totalMissed: number;
  autoVoided: number;
}

export interface LaneStatusItem {
  lane: InspectionLane;
  currentTicket: QueueTicket | null;
}

export interface CompleteInspectionResult {
  ticket: QueueTicket | null;
  record: InspectionRecord;
  shouldRequeue?: boolean;
}

export interface CertificateValidationResult {
  valid: boolean;
  record?: InspectionRecord;
}

export interface TimeSlotAvailable {
  startTime: Date;
  endTime: Date;
}
