// Simple in-memory data layer for MVP tests

export interface Component {
  id: string;
  name: string;
  location: string;
  quantity_total: number;
  quantity_available: number;
  qr_code_value?: string;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  component_id: string;
  type: 'borrow' | 'return';
  timestamp: string;
  due_date?: string;
  status: 'pending' | 'completed' | 'cancelled';
  notes?: string;
}

export interface Schedule {
  id: string;
  component_id: string;
  start_time: string;
  end_time: string;
  assigned_to_id?: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  created_at: string;
}

export const componentsStore: Component[] = [
  {
    id: 'comp-001',
    name: 'Smart Cabinet A',
    location: 'Lab 1',
    quantity_total: 1,
    quantity_available: 1,
    qr_code_value: 'component:comp-001',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const transactionsStore: Transaction[] = [];
export const schedulesStore: Schedule[] = [];
