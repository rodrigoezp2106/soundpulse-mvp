import React, { useState } from 'react';
import styles from './CoverImage.module.css';

interface CoverImageProps {
  src: string | null;
  alt: string;
  size?: number;
}

export const CoverImage: React.FC<CoverImageProps> = ({ src, alt, size = 64 }) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={styles.fallback}
        style={{ width: size, height: size }}
        role="img"
        aria-label={alt}
      >
        <svg viewBox="0 0 24 24" width={Math.round(size * 0.45)} height={Math.round(size * 0.45)} aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"
          />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      className={styles.cover}
      style={{ width: size, height: size }}
      onError={() => setHasError(true)}
    />
  );
};
