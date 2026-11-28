/** Recorridos de contenido insertado: cada subárbol se visita una vez por lote. */
export function elementRoots(nodes: Iterable<Element>, connected = true): Element[] {
  const candidates = new Set([...nodes].filter((node) => node.isConnected === connected));
  return [...candidates].filter((node) => {
    for (let parent = node.parentElement; parent; parent = parent.parentElement)
      if (candidates.has(parent)) return false;
    return true;
  });
}

export function scanElements<T extends Element>(root: Element, selector: string, visit: (element: T) => void) {
  if (root.matches(selector)) visit(root as T);
  // Imágenes, enlaces de texto, SVG y otros nodos hoja no requieren un recorrido interior.
  if (root.firstElementChild) root.querySelectorAll<T>(selector).forEach(visit);
}

interface Subscriber {
  added: (root: Element) => void;
  removed?: (root: Element) => void;
}
const subscribers = new Set<Subscriber>();
let observer: MutationObserver | null = null;

function notify(kind: keyof Subscriber, root: Element) {
  for (const listener of subscribers) {
    try { listener[kind]?.(root); }
    catch (error) {
      // Igual que con observadores separados: un consumidor no cancela los demás.
      if (typeof reportError === "function") reportError(error);
      else queueMicrotask(() => { throw error; });
    }
  }
}

/** Un solo observador para imágenes, entradas animadas, precarga y subtítulos. */
export function observeContent(subscriber: Subscriber): () => void {
  subscribers.add(subscriber);
  if (!observer) {
    observer = new MutationObserver((records) => {
      const added = new Set<Element>();
      const removed = new Set<Element>();
      for (const record of records) {
        for (const node of record.addedNodes) if (node instanceof Element) added.add(node);
        for (const node of record.removedNodes) if (node instanceof Element) removed.add(node);
      }
      for (const root of elementRoots(removed, false)) notify("removed", root);
      for (const root of elementRoots(added)) notify("added", root);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
  return () => {
    subscribers.delete(subscriber);
    if (!subscribers.size) { observer?.disconnect(); observer = null; }
  };
}
