import { flushSync } from "react-dom";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";
import { WedgeEventDebugger, type WedgeDebugEntry } from "./WedgeEventDebugger.ts";
import { useCoarsePointer } from "./useCoarsePointer.ts";

function scheduleRefocus(inputRef: RefObject<HTMLInputElement | null>) {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  });
}

function formatDetail(detail: Record<string, unknown>): string {
  try {
    return JSON.stringify(detail);
  } catch {
    return "[unserializable]";
  }
}

export function WedgeTester() {
  const inputRef = useRef<HTMLInputElement>(null);
  const debuggerRef = useRef<WedgeEventDebugger | null>(null);
  if (debuggerRef.current === null) {
    debuggerRef.current = new WedgeEventDebugger();
  }

  const [value, setValue] = useState("");
  const [entries, setEntries] = useState<readonly WedgeDebugEntry[]>([]);

  const showVkPanel = useCoarsePointer();
  const [virtualKeyboardOn, setVirtualKeyboardOn] = useState(false);
  const [vkInputMode, setVkInputMode] = useState<"text" | "search">("text");

  const effectiveInputMode: "none" | "text" | "search" =
    showVkPanel && virtualKeyboardOn ? vkInputMode : "none";

  const refocus = useCallback(() => {
    scheduleRefocus(inputRef);
  }, []);

  useLayoutEffect(() => {
    const dbg = debuggerRef.current!;
    const el = inputRef.current;
    if (!el) {
      return;
    }
    dbg.attach(el);
    scheduleRefocus(inputRef);
    return () => {
      dbg.detach();
    };
  }, []);

  useEffect(() => {
    const dbg = debuggerRef.current!;
    return dbg.subscribe((next) => setEntries(next));
  }, []);

  const toggleVirtualKeyboard = () => {
    flushSync(() => {
      setVirtualKeyboardOn((v) => !v);
    });
    refocus();
  };

  const setVkMode = (mode: "text" | "search") => {
    flushSync(() => {
      setVkInputMode(mode);
    });
    refocus();
  };

  const onInput = (e: FormEvent<HTMLInputElement>) => {
    setValue(e.currentTarget.value);
  };

  return (
    <div className="wedge-root">
      <header className="wedge-header">
        <h1 className="wedge-title">Wedge tester</h1>
        <p className="wedge-sub">
          Input centrado, <code>inputMode</code> por defecto <code>none</code> (sin teclado
          virtual). Enfocado para lector en cuña.
        </p>
      </header>

      <main className="wedge-main">
        <input
          ref={inputRef}
          className="wedge-input"
          type="text"
          name="wedge"
          autoComplete="off"
          spellCheck={false}
          aria-label="Campo de prueba cuña"
          inputMode={effectiveInputMode}
          value={value}
          onInput={onInput}
        />
      </main>

      {showVkPanel ? (
        <section className="wedge-vk" aria-label="Teclado virtual">
          <h2 className="wedge-vk-title">Teclado virtual (solo táctil)</h2>
          <div className="wedge-vk-row">
            <button type="button" onClick={toggleVirtualKeyboard}>
              {virtualKeyboardOn ? "Desactivar teclado virtual" : "Activar teclado virtual"}
            </button>
          </div>
          {virtualKeyboardOn ? (
            <div className="wedge-vk-row wedge-vk-modes">
              <span className="wedge-vk-label">inputMode:</span>
              <button
                type="button"
                className={vkInputMode === "text" ? "active" : ""}
                onClick={() => setVkMode("text")}
              >
                text
              </button>
              <button
                type="button"
                className={vkInputMode === "search" ? "active" : ""}
                onClick={() => setVkMode("search")}
              >
                search
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="wedge-debug" aria-label="Registro de eventos">
        <h2 className="wedge-debug-title">Eventos</h2>
        <ul className="wedge-debug-list">
          {[...entries].reverse().map((row) => (
            <li key={row.id} className="wedge-debug-line">
              <span className="wedge-debug-ts">{row.t}</span>
              <span className="wedge-debug-kind">{row.kind}</span>
              <span className="wedge-debug-detail">{formatDetail(row.detail)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
