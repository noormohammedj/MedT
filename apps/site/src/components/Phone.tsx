import { AnimatePresence, motion } from 'motion/react';

interface PhoneProps {
  src: string;
  alt: string;
  className?: string;
  /** Changing key triggers the cross-fade between screens. */
  screenKey?: string;
}

/** A simple device frame around an app screenshot (390x844 logical size). */
export function Phone({ src, alt, className, screenKey }: PhoneProps) {
  return (
    <div className={`phone ${className ?? ''}`}>
      <div className="phone-screen">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.img
            key={screenKey ?? src}
            src={src}
            alt={alt}
            loading="lazy"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.98 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          />
        </AnimatePresence>
      </div>
      <div className="phone-notch" aria-hidden />
    </div>
  );
}
