// app/gantt/page.jsx
"use client"
import dynamic from "next/dynamic";
const CustomGantt = dynamic(() => import("../../components/CustomGantt"), { ssr: false });

export default function Page() {
  return (
    <div style={{ padding: 16 }}>
      <CustomGantt />
    </div>
  );
}
