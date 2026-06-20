## 1. 架构设计

```mermaid
flowchart LR
    subgraph "前端 (React + TypeScript)"
        A["页面层 (Pages)"] --> B["组件层 (Components)"]
        B --> C["状态管理 (Zustand)"]
        C --> D["API层 (API Client)"]
        D --> E["工具层 (Utils)"]
    end

    subgraph "后端 (Express + TypeScript)"
        F["路由层 (Routes)"] --> G["控制层 (Controllers)"]
        G --> H["服务层 (Services)"]
        H --> I["数据层 (Repositories)"]
    end

    subgraph "数据存储"
        J["SQLite 数据库"] --> K["数据模型"]
    end

    D <-->|REST API| F
    I <--> J
```

## 2. 技术描述

- **前端**: React@18 + TypeScript + Vite + React Router DOM@6 + TailwindCSS@3 + Zustand@4 + Lucide React + Recharts
- **后端**: Express@4 + TypeScript + CORS + better-sqlite3
- **数据库**: SQLite (使用 better-sqlite3 驱动)
- **初始化工具**: vite-init
- **包管理器**: npm

## 3. 路由定义

| 路由 (前端) | 页面 | 用途 |
|------------|------|------|
| / | 叫号大屏 | 显示当前叫号、等待队列、检测线状态 |
| /ticket | 取号页 | 车主取号，输入车牌和车辆类型 |
| /console | 叫号控制台 | 叫号操作员控制面板 |
| /missed | 过号管理 | 过号车辆列表和处理 |
| /lanes | 检测线管理 | 检测线建档和配置 |
| /schedule | 排期日历 | 检测排期时间轴视图 |
| /slots | 时段管理 | 占用合并拆分管理 |
| /certificate | 合格标核发 | 检测结果录入和合格标发放 |
| /stats | 统计报表 | 数据统计和报表展示 |

| 路由 (后端 API) | 方法 | 用途 |
|---------------|------|------|
| /api/queue | GET | 获取排队队列 |
| /api/queue/ticket | POST | 取号（创建排队号码） |
| /api/queue/call | POST | 叫号 |
| /api/queue/recall | POST | 重叫 |
| /api/queue/complete | POST | 完成检测 |
| /api/missed | GET | 获取过号列表 |
| /api/missed/:id/requeue | POST | 过号重排队尾 |
| /api/missed/:id/void | POST | 作废号码 |
| /api/lanes | GET/POST | 检测线列表/新增 |
| /api/lanes/:id | PUT/DELETE | 更新/删除检测线 |
| /api/lanes/:id/items | GET/POST | 检测项列表/新增 |
| /api/schedule | GET | 获取排期数据 |
| /api/schedule/assign | POST | 分配检测时段 |
| /api/slots | GET | 获取时段占用 |
| /api/slots/merge | POST | 合并连续时段 |
| /api/slots/split | POST | 拆分占用时段 |
| /api/slots/cancel | POST | 临时取消检测 |
| /api/certificate | GET | 获取核发记录 |
| /api/certificate/issue | POST | 核发合格标志 |
| /api/stats | GET | 获取统计数据 |
| /api/stats/daily | GET | 获取每日统计 |

## 4. API 定义

```typescript
// 核心类型定义
interface Vehicle {
  id: string;
  plateNumber: string;
  vehicleType: 'car' | 'truck' | 'motorcycle' | 'bus';
  ownerName?: string;
  phone?: string;
}

interface QueueTicket {
  id: string;
  ticketNumber: string;
  vehicleId: string;
  vehicle: Vehicle;
  status: 'waiting' | 'calling' | 'processing' | 'missed' | 'completed' | 'void';
  position: number;
  missedCount: number;
  consecutiveMissed: number;
  assignedLaneId?: string;
  calledAt?: Date;
  createdAt: Date;
  completedAt?: Date;
}

interface InspectionLane {
  id: string;
  name: string;
  code: string;
  status: 'active' | 'inactive' | 'maintenance';
  type: 'comprehensive' | 'safety' | 'emission';
  items: InspectionItem[];
  createdAt: Date;
}

interface InspectionItem {
  id: string;
  name: string;
  code: string;
  duration: number; // 分钟
  laneId: string;
}

interface TimeSlot {
  id: string;
  laneId: string;
  ticketId: string;
  itemId: string;
  startTime: Date;
  endTime: Date;
  isMerged: boolean;
  mergedFrom?: string[];
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
}

interface InspectionRecord {
  id: string;
  ticketId: string;
  vehicleId: string;
  laneId: string;
  result: 'pass' | 'fail' | 'pending';
  inspector: string;
  inspectionDate: Date;
  certificateNumber?: string;
  certificateIssuedAt?: Date;
  notes?: string;
}

// API 请求响应
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

interface CallNextRequest {
  laneId: string;
}

interface MissedRequeueRequest {
  ticketId: string;
}

interface AssignSlotRequest {
  ticketId: string;
  laneId: string;
  itemIds: string[];
  startTime: Date;
}

interface MergeSlotsRequest {
  slotIds: string[];
}

interface SplitSlotRequest {
  slotId: string;
  splitPoints: Date[];
}

interface IssueCertificateRequest {
  recordId: string;
  certificateNumber: string;
  notes?: string;
}
```

## 5. 服务器架构图

```mermaid
flowchart TD
    A["客户端请求"] --> B["Express 路由层"]
    B --> C["中间件 (CORS, JSON解析, 日志)"]
    C --> D["控制器 (Controllers)"]
    D --> E["业务服务层 (Services)"]
    E --> F["数据仓储层 (Repositories)"]
    F --> G["SQLite 数据库"]
    
    E --> H["业务逻辑"]
    H --> I["队列管理逻辑"]
    H --> J["过号处理逻辑"]
    H --> K["时段合并逻辑"]
    H --> L["时段拆分逻辑"]
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    VEHICLE ||--o{ QUEUE_TICKET : has
    QUEUE_TICKET ||--o{ TIME_SLOT : "assigned to"
    QUEUE_TICKET ||--o| INSPECTION_RECORD : "has"
    INSPECTION_LANE ||--o{ INSPECTION_ITEM : contains
    INSPECTION_LANE ||--o{ TIME_SLOT : "has"
    INSPECTION_ITEM ||--o{ TIME_SLOT : "scheduled in"

    VEHICLE {
        string id PK
        string plateNumber
        string vehicleType
        string ownerName
        string phone
        datetime createdAt
    }

    QUEUE_TICKET {
        string id PK
        string ticketNumber
        string vehicleId FK
        string status
        int position
        int missedCount
        int consecutiveMissed
        string assignedLaneId FK
        datetime calledAt
        datetime createdAt
        datetime completedAt
    }

    INSPECTION_LANE {
        string id PK
        string name
        string code
        string status
        string type
        datetime createdAt
    }

    INSPECTION_ITEM {
        string id PK
        string name
        string code
        int duration
        string laneId FK
    }

    TIME_SLOT {
        string id PK
        string laneId FK
        string ticketId FK
        string itemId FK
        datetime startTime
        datetime endTime
        boolean isMerged
        string mergedFrom
        string status
    }

    INSPECTION_RECORD {
        string id PK
        string ticketId FK
        string vehicleId FK
        string laneId FK
        string result
        string inspector
        datetime inspectionDate
        string certificateNumber
        datetime certificateIssuedAt
        string notes
    }
```

### 6.2 数据定义语言

```sql
-- 车辆表
CREATE TABLE vehicles (
    id TEXT PRIMARY KEY,
    plate_number TEXT NOT NULL UNIQUE,
    vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('car', 'truck', 'motorcycle', 'bus')),
    owner_name TEXT,
    phone TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 排队号码表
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

-- 检测线表
CREATE TABLE inspection_lanes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance')),
    type TEXT NOT NULL CHECK (type IN ('comprehensive', 'safety', 'emission')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 检测项表
CREATE TABLE inspection_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    duration INTEGER NOT NULL,
    lane_id TEXT NOT NULL REFERENCES inspection_lanes(id),
    UNIQUE(code, lane_id)
);

-- 时段表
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

-- 检测记录表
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

-- 索引
CREATE INDEX idx_queue_status ON queue_tickets(status);
CREATE INDEX idx_queue_position ON queue_tickets(position);
CREATE INDEX idx_slots_lane_time ON time_slots(lane_id, start_time);
CREATE INDEX idx_slots_ticket ON time_slots(ticket_id);
CREATE INDEX idx_records_vehicle ON inspection_records(vehicle_id);

-- 初始数据 - 检测线
INSERT INTO inspection_lanes (id, name, code, status, type) VALUES
('lane-1', '1号综合检测线', 'L001', 'active', 'comprehensive'),
('lane-2', '2号综合检测线', 'L002', 'active', 'comprehensive'),
('lane-3', '3号安全检测线', 'L003', 'active', 'safety'),
('lane-4', '4号尾气检测线', 'L004', 'active', 'emission');

-- 初始数据 - 检测项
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
```
