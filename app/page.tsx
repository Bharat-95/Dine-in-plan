import  GanttWrapper  from "@/components/GanttWrapper";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.main}>
      <GanttWrapper />
    </main>
  );
}
