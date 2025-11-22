"use client";

import dynamic from "next/dynamic";
import { ganttProps } from "../ganttConfig";

// Load Syncfusion Gantt only on client
const Gantt = dynamic(() => import("./Gantt"), {
  ssr: false,
  loading: () => (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
      }}
    >
      <p>Loading Gantt...</p>
    </div>
  ),
});

export default function GanttWrapper() {
  return <Gantt {...ganttProps} />;
}
