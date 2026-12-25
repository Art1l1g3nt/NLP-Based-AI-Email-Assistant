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
  // Lightweight, rule-based relevance classifier to decide if a text should be stored as memory
  classifyRelevance(text: string): { relevant: boolean; confidence: number; reason: string; needsConfirmation: boolean } {
    const normalized = text.trim().toLowerCase();
    if (!normalized) {
      return { relevant: false, confidence: 0.0, reason: 'empty', needsConfirmation: false };
    }

    // Obvious small talk / greetings / fillers that should not be stored
    const smallTalkPatterns = [
      /^hi[!. ]?$/, /^hey[!. ]?$/, /^hello[!. ]?$/,
      /how's it going/, /how are you/, /what's up/, /sup\b/, /yo\b/,
      /nice to meet you/, /good (morning|afternoon|evening)/,
      /thank(s| you)\b/, /okay\b|ok\b|k\b/, /cool\b|awesome\b|great\b/,
    ];
    if (smallTalkPatterns.some((re) => re.test(normalized))) {
      return { relevant: false, confidence: 0.1, reason: 'small_talk', needsConfirmation: false };
    }

    // Very short utterances are usually not worth storing unless explicitly marked
    if (normalized.length < 12 && !normalized.startsWith('remember')) {
      return { relevant: false, confidence: 0.2, reason: 'too_short', needsConfirmation: false };
    }

    // Strong indicators of relevance
    const strongIndicators = [
      /remember\b/, /note that\b/, /for future reference/,
      /my preference is/, /i prefer/, /i usually/, /i like to/,
      /never \b.*(join|accept)/, /always \b/,
      /deadline|due\b|meeting|schedule|remind|follow up|task|todo|to-do/,
      /email\b.*(from|to|about)/,
    ];
    if (strongIndicators.some((re) => re.test(normalized))) {
      return { relevant: true, confidence: 0.9, reason: 'strong_indicator', needsConfirmation: false };
    }

    // Weak indicators that might need confirmation
    const weakIndicators = [
      /don't forget/, /keep in mind/, /important/, /policy|rule|habit/,
      /project|client|account|invoice|meeting|schedule/,
    ];
    if (weakIndicators.some((re) => re.test(normalized))) {
      return { relevant: true, confidence: 0.6, reason: 'weak_indicator', needsConfirmation: true };
    }

    // Default: not relevant
    return { relevant: false, confidence: 0.3, reason: 'default_exclude', needsConfirmation: false };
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
  update(id: string, updates: Partial<MemoryItem>): MemoryItem[] {
    const items = load();
    const updated = items.map(item => 
      item.id === id 
        ? { ...item, ...updates, timestamp: new Date().toLocaleString() }
        : item
    );
    save(updated);
    return updated;
  },
  delete(id: string): MemoryItem[] {
    const items = load();
    const filtered = items.filter(item => item.id !== id);
    save(filtered);
    return filtered;
  },
  clear() {
    save([]);
  }
};
