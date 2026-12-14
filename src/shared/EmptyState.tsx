import React from 'react';
import styles from './EmptyState.module.css';

interface EmptyStateProps {
  title: string;
  description: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description }) => (
  <div className={styles.box} role="status">
    <h3 className={styles.title}>{title}</h3>
    <p className={styles.desc}>{description}</p>
  </div>
);
