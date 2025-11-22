import  GanttWrapper  from "@/components/GanttWrapper";
import "@bryntum/gantt/gantt.stockholm.css";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.main}>
      <GanttWrapper />
    </main>
  );
}
