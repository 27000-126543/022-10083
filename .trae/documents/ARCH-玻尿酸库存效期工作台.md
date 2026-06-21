## 1. 架构设计

```mermaid
graph TB
    subgraph "前端展示层"
        A["React 18 组件"]
        B["React Router 路由"]
        C["TailwindCSS 样式"]
        D["Recharts 图表"]
        E["Lucide React 图标"]
    end
    subgraph "状态管理层"
        F["React Context"]
        G["useReducer"]
        H["LocalStorage 持久化"]
    end
    subgraph "数据层"
        I["Mock 数据服务"]
        J["工具函数库"]
    end
    A --> B
    A --> C
    A --> D
    A --> E
    A --> F
    F --> G
    F --> H
    F --> I
    I --> J
```

## 2. 技术说明

- 前端框架：React@18 + React Router@6
- 构建工具：Vite@5
- 样式方案：TailwindCSS@3 + PostCSS + Autoprefixer
- 图表库：Recharts@2（轻量级、与 React 生态集成良好）
- 图标库：Lucide React（现代简洁线性图标）
- 状态管理：React Context + useReducer（无需引入 Redux，规模适中）
- 数据持久化：LocalStorage（模拟后端存储）
- 后端：无（纯前端 Mock 数据演示）
- 数据库：无（使用 JSON Mock 数据）

## 3. 路由定义

| 路由路径 | 页面名称 | 说明 |
|----------|----------|------|
| / | 库存总览 | 默认首页，库存看板 |
| /inventory | 库存总览 | 库存查询、统计、效期分布 |
| /inbound | 批号入库 | 扫码入库、入库记录 |
| /outbound | 领用出库 | FIFO推荐、领用关联、出库确认 |
| /alert | 效期预警 | 预警配置、预警列表、消耗清单 |
| /stocktake | 盘点记录 | 盘点任务、逐支盘点、差异登记 |
| /reports | 报表中心 | 月度报表、损耗统计、滞销分析 |

## 4. 数据模型

### 4.1 数据模型 ER 图

```mermaid
erDiagram
    PRODUCT ||--o{ BATCH : "包含多个批号"
    SUPPLIER ||--o{ BATCH : "供应"
    BATCH ||--o{ INBOUND_RECORD : "入库记录"
    BATCH ||--o{ OUTBOUND_RECORD : "出库记录"
    BATCH ||--o{ STOCKTAKE_ITEM : "盘点明细"
    CUSTOMER ||--o{ OUTBOUND_RECORD : "关联顾客"
    DOCTOR ||--o{ OUTBOUND_RECORD : "开单医生"
    STOCKTAKE ||--o{ STOCKTAKE_ITEM : "包含明细"
    PRODUCT {
        string id PK
        string name
        string brand
        string spec
        decimal unit_price
        string category
    }
    SUPPLIER {
        string id PK
        string name
        string contact
        string phone
    }
    BATCH {
        string id PK
        string product_id FK
        string batch_no
        date production_date
        date expiry_date
        int quantity
        decimal unit_price
        string supplier_id FK
        string warehouse
        string cold_chain_cert
        datetime created_at
    }
    INBOUND_RECORD {
        string id PK
        string batch_id FK
        int quantity
        string operator
        datetime created_at
        string remark
    }
    OUTBOUND_RECORD {
        string id PK
        string batch_id FK
        string type
        int quantity
        string doctor_id FK
        string customer_id FK
        string project_name
        string operator
        datetime created_at
        string remark
    }
    DOCTOR {
        string id PK
        string name
        string department
    }
    CUSTOMER {
        string id PK
        string name
        string phone
    }
    STOCKTAKE {
        string id PK
        string title
        string status
        string warehouse
        string operator
        datetime created_at
        datetime finished_at
        string remark
    }
    STOCKTAKE_ITEM {
        string id PK
        string stocktake_id FK
        string batch_id FK
        int system_qty
        int actual_qty
        int diff_qty
        string diff_reason
        string remark
    }
```

### 4.2 核心数据类型定义

```typescript
// 产品
interface Product {
  id: string;
  name: string;
  brand: string;
  spec: string;
  unitPrice: number;
  category: string;
}

// 供应商
interface Supplier {
  id: string;
  name: string;
  contact: string;
  phone: string;
}

// 库存批次
interface Batch {
  id: string;
  productId: string;
  batchNo: string;
  productionDate: string;
  expiryDate: string;
  quantity: number;
  unitPrice: number;
  supplierId: string;
  warehouse: string;
  coldChainCert?: string;
  createdAt: string;
}

// 入库记录
interface InboundRecord {
  id: string;
  batchId: string;
  quantity: number;
  operator: string;
  createdAt: string;
  remark?: string;
}

// 出库类型
type OutboundType = 'normal' | 'split' | 'return' | 'damage' | 'transfer';

// 出库记录
interface OutboundRecord {
  id: string;
  batchId: string;
  type: OutboundType;
  quantity: number;
  doctorId?: string;
  customerId?: string;
  projectName?: string;
  operator: string;
  createdAt: string;
  remark?: string;
}

// 医生
interface Doctor {
  id: string;
  name: string;
  department: string;
}

// 顾客
interface Customer {
  id: string;
  name: string;
  phone: string;
}

// 盘点单
type StocktakeStatus = 'pending' | 'in_progress' | 'completed';

interface Stocktake {
  id: string;
  title: string;
  status: StocktakeStatus;
  warehouse: string;
  operator: string;
  createdAt: string;
  finishedAt?: string;
  remark?: string;
  items: StocktakeItem[];
}

// 盘点明细
type DiffReason = 'over' | 'short' | 'damaged' | 'misdelivered' | 'other';

interface StocktakeItem {
  id: string;
  stocktakeId: string;
  batchId: string;
  systemQty: number;
  actualQty: number;
  diffQty: number;
  diffReason?: DiffReason;
  remark?: string;
}

// 效期预警级别
type AlertLevel = 'normal' | 'level3' | 'level2' | 'level1' | 'expired';

// 预警配置
interface AlertConfig {
  level1Days: number;  // 红色，默认30天
  level2Days: number;  // 橙色，默认60天
  level3Days: number;  // 黄色，默认90天
}

// 操作日志
interface OperationLog {
  id: string;
  type: 'inbound' | 'outbound' | 'stocktake' | 'config';
  refId: string;
  operator: string;
  action: string;
  createdAt: string;
  remark?: string;
}
```

## 5. 目录结构

```
src/
├── assets/              # 静态资源
├── components/          # 通用组件
│   ├── Layout/          # 布局组件
│   │   ├── Sidebar.tsx
│   │   ├── Header.tsx
│   │   └── index.tsx
│   ├── common/          # 基础组件
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Badge.tsx
│   │   ├── Input.tsx
│   │   ├── Select.tsx
│   │   ├── Modal.tsx
│   │   ├── Table.tsx
│   │   └── DatePicker.tsx
│   └── charts/          # 图表组件
│       ├── PieChart.tsx
│       └── BarChart.tsx
├── context/             # 全局状态
│   ├── StoreContext.tsx
│   └── types.ts
├── data/                # Mock 数据
│   ├── products.ts
│   ├── batches.ts
│   ├── suppliers.ts
│   ├── doctors.ts
│   ├── customers.ts
│   ├── records.ts
│   └── stocktakes.ts
├── pages/               # 页面组件
│   ├── Inventory.tsx
│   ├── Inbound.tsx
│   ├── Outbound.tsx
│   ├── Alert.tsx
│   ├── Stocktake.tsx
│   └── Reports.tsx
├── utils/               # 工具函数
│   ├── date.ts
│   ├── alert.ts
│   ├── storage.ts
│   └── export.ts
├── App.tsx
├── main.tsx
└── index.css
```

## 6. 全局状态管理设计

使用 React Context + useReducer 实现，核心 State 结构：

```typescript
interface AppState {
  batches: Batch[];
  inboundRecords: InboundRecord[];
  outboundRecords: OutboundRecord[];
  stocktakes: Stocktake[];
  products: Product[];
  suppliers: Supplier[];
  doctors: Doctor[];
  customers: Customer[];
  alertConfig: AlertConfig;
  currentUser: { role: 'admin' | 'nurse' | 'manager'; name: string };
}
```

核心 Action：
- `ADD_BATCH`：新增入库批次
- `UPDATE_BATCH_QUANTITY`：更新批次库存数量
- `ADD_OUTBOUND`：新增出库记录
- `CREATE_STOCKTAKE`：创建盘点单
- `UPDATE_STOCKTAKE_ITEM`：更新盘点明细
- `COMPLETE_STOCKTAKE`：完成盘点
- `UPDATE_ALERT_CONFIG`：更新预警配置
