import { createContext, useContext, type ReactNode } from 'react';

export const HeadContext = createContext<ReactNode[] | null>(null);
export default function Head({ children }: { children: ReactNode }) {
  useContext(HeadContext)?.push(children);
  return null;
}
