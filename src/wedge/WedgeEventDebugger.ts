export type WedgeDebugEntry = {
  id: number;
  t: number;
  kind: string;
  detail: Record<string, unknown>;
};

export type WedgeDebugListener = (entries: readonly WedgeDebugEntry[]) => void;

const DEFAULT_MAX = 150;

function keyboardDetail(e: KeyboardEvent): Record<string, unknown> {
  return {
    key: e.key,
    code: e.code,
    repeat: e.repeat,
    ctrlKey: e.ctrlKey,
    altKey: e.altKey,
    shiftKey: e.shiftKey,
    metaKey: e.metaKey,
  };
}

function inputEventDetail(e: InputEvent): Record<string, unknown> {
  return {
    data: e.data,
    inputType: e.inputType,
    isComposing: e.isComposing,
  };
}

function clipboardTypes(e: ClipboardEvent): string[] {
  const dt = e.clipboardData;
  if (!dt) {
    return [];
  }
  try {
    return [...dt.types];
  } catch {
    return [];
  }
}

export class WedgeEventDebugger {
  private readonly maxEntries: number;
  private entries: WedgeDebugEntry[] = [];
  private nextId = 0;
  private readonly listeners = new Set<WedgeDebugListener>();
  private attached: HTMLInputElement | null = null;
  private readonly bound: Array<[keyof HTMLElementEventMap, EventListener]> = [];

  constructor(maxEntries: number = DEFAULT_MAX) {
    this.maxEntries = maxEntries;
  }

  subscribe(listener: WedgeDebugListener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  snapshot(): readonly WedgeDebugEntry[] {
    return this.entries;
  }

  private notify(): void {
    const snap = this.snapshot();
    for (const fn of this.listeners) {
      fn(snap);
    }
  }

  private push(kind: string, detail: Record<string, unknown>): void {
    this.entries.push({
      id: this.nextId++,
      t: Date.now(),
      kind,
      detail,
    });
    if (this.entries.length > this.maxEntries) {
      this.entries.shift();
    }
    this.notify();
  }

  attach(input: HTMLInputElement): void {
    this.detach();
    this.attached = input;

    const add = <K extends keyof HTMLElementEventMap>(
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void,
    ) => {
      const listener = (e: Event) => fn(e as HTMLElementEventMap[K]);
      input.addEventListener(type, listener);
      this.bound.push([type, listener]);
    };

    add("focus", () => this.push("focus", {}));
    add("blur", () => this.push("blur", {}));

    add("keydown", (e) => this.push("keydown", keyboardDetail(e)));
    add("keyup", (e) => this.push("keyup", keyboardDetail(e)));

    add("beforeinput", (e) => {
      if (e instanceof InputEvent) {
        this.push("beforeinput", inputEventDetail(e));
      } else {
        this.push("beforeinput", {});
      }
    });

    add("input", (e) => {
      const el = e.currentTarget as HTMLInputElement;
      const base = e instanceof InputEvent ? inputEventDetail(e) : {};
      this.push("input", { ...base, value: el.value });
    });

    add("change", (e) => {
      const el = e.currentTarget as HTMLInputElement;
      this.push("change", { value: el.value });
    });

    add("compositionstart", () => this.push("compositionstart", {}));
    add("compositionupdate", (e) => this.push("compositionupdate", { data: e.data }));
    add("compositionend", (e) => this.push("compositionend", { data: e.data }));

    add("paste", (e) => this.push("paste", { types: clipboardTypes(e) }));
    add("cut", (e) => this.push("cut", { types: clipboardTypes(e) }));

    add("select", () => {
      const el = input;
      this.push("select", {
        selectionStart: el.selectionStart,
        selectionEnd: el.selectionEnd,
      });
    });
  }

  detach(): void {
    if (!this.attached) {
      return;
    }
    for (const [type, listener] of this.bound) {
      this.attached.removeEventListener(type, listener);
    }
    this.bound.length = 0;
    this.attached = null;
  }
}
