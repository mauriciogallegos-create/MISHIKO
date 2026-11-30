import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

/**
 * React Bits-inspired subtle ambient background adapted to MISHIKO's warm
 * terracotta (#9E3304) and golden amber (#D97706) palette.
 * Stays strictly behind content (pointer-events-none, low opacity) and respects reduced motion.
 */
export const AmbientCanvas: React.FC<{ className?: string }> = ({ className = '' }) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      <motion.div
        className="absolute -top-24 -right-20 w-[28rem] h-[28rem] rounded-full blur-3xl"
        style={{ backgroundColor: 'var(--mishiko-orb-1, rgba(159, 18, 57, 0.08))' }}
        animate={
          prefersReducedMotion
            ? undefined
            : {
                x: [0, -24, 12, 0],
                y: [0, 18, -10, 0],
                scale: [1, 1.05, 0.98, 1],
              }
        }
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />
      <motion.div
        className="absolute -bottom-28 -left-24 w-[24rem] h-[24rem] rounded-full blur-3xl"
        style={{ backgroundColor: 'var(--mishiko-orb-2, rgba(225, 29, 72, 0.07))' }}
        animate={
          prefersReducedMotion
            ? undefined
            : {
                x: [0, 20, -14, 0],
                y: [0, -16, 12, 0],
                scale: [1, 0.96, 1.04, 1],
              }
        }
        transition={{
          duration: 22,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />
    </div>
  );
};
