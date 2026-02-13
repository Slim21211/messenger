import styles from './Chat.module.scss';

interface TypingIndicatorProps {
  users: string[];
}

export const TypingIndicator = ({ users }: TypingIndicatorProps) => {
  if (users.length === 0) return null;

  const text =
    users.length === 1
      ? `${users[0]} печатает...`
      : users.length === 2
        ? `${users[0]} и ${users[1]} печатают...`
        : `${users[0]} и ещё ${users.length - 1} печатают...`;

  return (
    <div className={styles.typingIndicator}>
      <div className={styles.typingDots}>
        <span></span>
        <span></span>
        <span></span>
      </div>
      <span className={styles.typingText}>{text}</span>
    </div>
  );
};
