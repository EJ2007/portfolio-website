import { en } from "@/content/en";
import styles from "./page.module.css";

export default function Home() {
  const { heading, intro, status } = en.home;

  return (
    <main className={styles.intro}>
      <h1>{heading}</h1>
      <p>{intro}</p>
      <p className={styles.status}>{status}</p>
    </main>
  );
}
