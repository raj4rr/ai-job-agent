/// <reference types="vite/client" />

declare module 'react' {
  export function useState<T>(initial: T | (() => T)): [T, (value: T | ((prev: T) => T)) => void];
  export function useEffect(effect: () => void | (() => void), deps?: unknown[]): void;
  export function useRef<T>(initial: T): { current: T };
  export type FormEvent<T = Element> = {
    preventDefault(): void;
    currentTarget: T;
    target: EventTarget;
  };
  const React: any;
  export default React;
}

declare module 'react-dom/client' {
  export function createRoot(container: Element | DocumentFragment): { render(children: any): void };
}

declare module 'react/jsx-runtime';
declare module '*.css';
