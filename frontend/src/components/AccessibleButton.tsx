import React, { KeyboardEvent, MouseEvent } from 'react';

interface AccessibleButtonProps {
  onClick: (e: MouseEvent<HTMLButtonElement>) => void;
  ariaLabel?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * A button that is fully keyboard accessible and supports optional aria-label.
 * It triggers onClick for both mouse click and Enter/Space key presses.
 */
export const AccessibleButton: React.FC<AccessibleButtonProps> = ({
  onClick,
  ariaLabel,
  className = '',
  children,
}) => {
  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      // Reuse the onClick handler for keyboard activation
      // @ts-ignore – synthetic event type mismatch is acceptable here
      onClick(e as any);
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
      onKeyDown={handleKeyDown}
      aria-label={ariaLabel}
      className={className}
    >
      {children}
    </button>
  );
};
