CREATE TABLE vehicles (
    id TEXT PRIMARY KEY,
    plate_number TEXT NOT NULL UNIQUE,
    vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('car', 'truck', 'motorcycle', 'bus')),
    owner_name TEXT,
    phone TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE queue_tickets (
    id TEXT PRIMARY KEY,
    ticket_number TEXT NOT NULL UNIQUE,
    vehicle_id TEXT NOT NULL REFERENCES vehicles(id),
    status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'calling', 'processing', 'missed', 'completed', 'void')),
    position INTEGER NOT NULL,
    missed_count INTEGER NOT NULL DEFAULT 0,
    consecutive_missed INTEGER NOT NULL DEFAULT 0,
    assigned_lane_id TEXT REFERENCES inspection_lanes(id),
    called_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME
);

CREATE TABLE inspection_lanes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance')),
    type TEXT NOT NULL CHECK (type IN ('comprehensive', 'safety', 'emission')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE inspection_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    duration INTEGER NOT NULL,
    lane_id TEXT NOT NULL REFERENCES inspection_lanes(id),
    UNIQUE(code, lane_id)
);

CREATE TABLE time_slots (
    id TEXT PRIMARY KEY,
    lane_id TEXT NOT NULL REFERENCES inspection_lanes(id),
    ticket_id TEXT NOT NULL REFERENCES queue_tickets(id),
    item_id TEXT NOT NULL REFERENCES inspection_items(id),
    start_time DATETIME NOT NULL,
    end_time DATETIME NOT NULL,
    is_merged BOOLEAN NOT NULL DEFAULT 0,
    merged_from TEXT,
    status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'completed', 'cancelled')),
    CHECK (start_time < end_time)
);

CREATE TABLE inspection_records (
    id TEXT PRIMARY KEY,
    ticket_id TEXT NOT NULL REFERENCES queue_tickets(id),
    vehicle_id TEXT NOT NULL REFERENCES vehicles(id),
    lane_id TEXT NOT NULL REFERENCES inspection_lanes(id),
    result TEXT NOT NULL DEFAULT 'pending' CHECK (result IN ('pass', 'fail', 'pending')),
    inspector TEXT NOT NULL,
    inspection_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    certificate_number TEXT UNIQUE,
    certificate_issued_at DATETIME,
    notes TEXT
);

CREATE INDEX idx_queue_status ON queue_tickets(status);
CREATE INDEX idx_queue_position ON queue_tickets(position);
CREATE INDEX idx_slots_lane_time ON time_slots(lane_id, start_time);
CREATE INDEX idx_slots_ticket ON time_slots(ticket_id);
CREATE INDEX idx_records_vehicle ON inspection_records(vehicle_id);

INSERT INTO inspection_lanes (id, name, code, status, type) VALUES
('lane-1', '1号综合检测线', 'L001', 'active', 'comprehensive'),
('lane-2', '2号综合检测线', 'L002', 'active', 'comprehensive'),
('lane-3', '3号安全检测线', 'L003', 'active', 'safety'),
('lane-4', '4号尾气检测线', 'L004', 'active', 'emission');

INSERT INTO inspection_items (id, name, code, duration, lane_id) VALUES
('item-1', '外观检测', 'VIS', 10, 'lane-1'),
('item-2', '底盘检测', 'CHS', 15, 'lane-1'),
('item-3', '制动检测', 'BRK', 12, 'lane-1'),
('item-4', '灯光检测', 'LGT', 8, 'lane-1'),
('item-5', '外观检测', 'VIS', 10, 'lane-2'),
('item-6', '底盘检测', 'CHS', 15, 'lane-2'),
('item-7', '制动检测', 'BRK', 12, 'lane-2'),
('item-8', '灯光检测', 'LGT', 8, 'lane-2'),
('item-9', '制动检测', 'BRK', 12, 'lane-3'),
('item-10', '灯光检测', 'LGT', 8, 'lane-3'),
('item-11', '侧滑检测', 'SID', 5, 'lane-3'),
('item-12', '尾气检测', 'EMI', 20, 'lane-4');
