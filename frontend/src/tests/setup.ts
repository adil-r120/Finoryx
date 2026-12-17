import '@testing-library/jest-dom/vitest';
import React from 'react';
import { vi } from 'vitest';

vi.mock('recharts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('recharts')>();
  return {
    ...actual,
    ResponsiveContainer: ({
      children,
    }: {
      children?: React.ReactNode;
    }) =>
      React.createElement(
        'div',
        { style: { width: 800, height: 400 } },
        React.isValidElement(children)
          ? React.cloneElement(
              children as React.ReactElement<{ width?: number; height?: number }>,
              { width: 800, height: 400 }
            )
          : children
      ),
  };
});

function createStorageMock(): Storage {
  let store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store = new Map<string, string>();
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

function ensureStorage(name: 'localStorage' | 'sessionStorage') {
  const existing = globalThis[name];
  if (
    typeof existing === 'undefined' ||
    typeof existing.getItem !== 'function' ||
    typeof existing.setItem !== 'function' ||
    typeof existing.clear !== 'function'
  ) {
    const mock = createStorageMock();
    Object.defineProperty(globalThis, name, { value: mock, configurable: true, writable: true });
    if (typeof window !== 'undefined') {
      Object.defineProperty(window, name, { value: mock, configurable: true, writable: true });
    }
  }
}

ensureStorage('localStorage');
ensureStorage('sessionStorage');

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver = ResizeObserverMock;

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
