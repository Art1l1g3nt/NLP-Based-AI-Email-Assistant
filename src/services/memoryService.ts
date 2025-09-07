export type MemoryType = "preference" | "conversation" | "draft";

export interface MemoryItem {
  id: string;
  type: MemoryType;
  content: string;
  timestamp: string;
  confidence: number;
}

const STORAGE_KEY = "ai_memories";

function load(): MemoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function save(items: MemoryItem[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export const memoryService = {
  getAll(): MemoryItem[] {
    return load();
  },
  add(item: Omit<MemoryItem, "id" | "timestamp" | "confidence"> & Partial<Pick<MemoryItem, "confidence">>): MemoryItem[] {
    const items = load();
    const newItem: MemoryItem = {
      id: crypto.randomUUID?.() || String(Date.now()),
      timestamp: new Date().toLocaleString(),
      confidence: item.confidence ?? 0.9,
      ...item,
    } as MemoryItem;
    const next = [newItem, ...items].slice(0, 500);
    save(next);
    return next;
  },
  clear() {
    save([]);
  }
};
