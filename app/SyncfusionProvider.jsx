"use client";

import { useEffect } from "react";

export default function SyncfusionProvider({ children }) {
  useEffect(() => {
    async function loadLicense() {
      const { registerLicense } = await import("@syncfusion/ej2-base");

      registerLicense(
        "Ngo9BigBOggjHTQxAR8/V1JFaF1cXGFCf1FpR2JGfV5ycUVOal9UTndbUj0eQnxTdEBiWH1fcnRWQ2NaVUx1V0leYg=="
      );
    }

    loadLicense();
  }, []);

  return <>{children}</>;
}
