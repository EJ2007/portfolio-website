import type { ReactNode } from "react";
import styles from "./titled-row.module.css";

type Props = { heading: string; children: ReactNode };

/** A heading on the left with its text on the right. Stacks on phones. */
export function TitledRow({ heading, children }: Props) {
  return (
    <section className={styles.row}>
      <h2>{heading}</h2>
      <div>{children}</div>
    </section>
  );
}
