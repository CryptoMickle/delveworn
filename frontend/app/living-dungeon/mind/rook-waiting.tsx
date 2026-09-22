import styles from "./decisions.module.css";

export function RookWaiting({ onStop }: { onStop: () => void }) {
  return <button type="button" className={styles.stopWaiting} onClick={onStop}>Stop waiting</button>;
}
