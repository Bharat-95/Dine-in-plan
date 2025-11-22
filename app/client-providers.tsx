"use client";

import SyncfusionProvider from "./SyncfusionProvider";

export default function ClientProviders({ children }: { children: React.ReactNode }) {
  return <SyncfusionProvider>{children}</SyncfusionProvider>;
}
