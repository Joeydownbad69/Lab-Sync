export interface Component {
  id: string;
  name: string;
  description?: string | null;
  location: string;
  quantityTotal: number;
  quantityAvailable: number;
  qrCodeValue?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  componentId: string;
  type: "borrow" | "return";
  status: "pending" | "approved" | "completed" | "cancelled";
  dueDate?: string | null;
  returnedAt?: string | null;
  notes?: string | null;
  createdAt: string;
  component?: Pick<Component, "id" | "name" | "location">;
}

export interface Schedule {
  id: string;
  componentId: string;
  assignedToId?: string | null;
  startTime: string;
  endTime: string;
  status: "scheduled" | "completed" | "cancelled";
  notes?: string | null;
  createdAt: string;
  component?: Pick<Component, "id" | "name" | "location">;
}

export interface User {
  id: string;
  email: string;
  name?: string | null;
  role: "student" | "staff" | "admin";
}

async function fetchAPI(endpoint: string, options?: RequestInit) {
  const res = await fetch(`/api${endpoint}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!res.ok) throw new Error(`API Error: ${res.status} ${res.statusText}`);
  return res.json();
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const data = await fetchAPI("/auth/me");
    return data.user ?? null;
  } catch {
    return null;
  }
}

export async function logout() {
  return fetchAPI("/auth/me", { method: "DELETE" });
}

export async function getComponents() {
  return fetchAPI("/components") as Promise<Component[]>;
}

export async function getComponent(id: string) {
  return fetchAPI(`/components/${id}`) as Promise<Component>;
}

export async function createComponent(data: { name: string; description?: string; location: string; quantity: number }) {
  return fetchAPI("/components", { method: "POST", body: JSON.stringify(data) }) as Promise<Component>;
}

export async function updateComponent(id: string, data: Partial<Pick<Component, "name" | "description" | "location" | "quantityTotal" | "quantityAvailable">>) {
  return fetchAPI(`/components/${id}`, { method: "PUT", body: JSON.stringify(data) }) as Promise<Component>;
}

export async function deleteComponent(id: string) {
  return fetchAPI(`/components/${id}`, { method: "DELETE" });
}

export async function getTransactions() {
  return fetchAPI("/transactions") as Promise<Transaction[]>;
}

export async function borrowItem(data: { userId: string; componentId: string; dueDate?: string; notes?: string }) {
  return fetchAPI("/transactions/borrow", { method: "POST", body: JSON.stringify(data) }) as Promise<Transaction>;
}

export async function returnItem(transactionId: string, notes?: string) {
  return fetchAPI("/transactions/return", { method: "POST", body: JSON.stringify({ transactionId, notes }) }) as Promise<Transaction>;
}

export async function getSchedules() {
  return fetchAPI("/schedules") as Promise<Schedule[]>;
}

export async function createSchedule(data: { componentId: string; assignedToId?: string; startTime: string; endTime: string; notes?: string }) {
  return fetchAPI("/schedules", { method: "POST", body: JSON.stringify(data) }) as Promise<Schedule>;
}

export async function updateSchedule(id: string, data: { status?: string; notes?: string }) {
  return fetchAPI(`/schedules/${id}`, { method: "PUT", body: JSON.stringify(data) }) as Promise<Schedule>;
}

export async function deleteSchedule(id: string) {
  return fetchAPI(`/schedules/${id}`, { method: "DELETE" });
}
