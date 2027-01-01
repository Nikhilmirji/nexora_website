import { motion } from 'framer-motion';

/** Section heading in the club's style. The last word, or the given accent, is cyan. */
export function Heading({ title, accent, intro, as: Tag = 'h2', className = '' }) {
  const words = title.trim().split(' ');
  const lit = accent ?? (words.length > 1 ? words.pop() : '');
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className={`mb-12 flex flex-col items-center text-center ${className}`}
    >
      <Tag className="text-balance text-3xl font-bold leading-tight text-white sm:text-4xl md:text-5xl">
        {words.join(' ')} {lit && <span className="text-primary">{lit}</span>}
      </Tag>
      <div className="mt-5 h-1 w-20 rounded-full bg-gradient-to-r from-primary to-accent" />
      {intro && <p className="mt-6 max-w-2xl text-pretty leading-relaxed text-text-secondary">{intro}</p>}
    </motion.div>
  );
}

export const Reveal = ({ children, delay = 0, className = '', ...rest }) => (
  <motion.div
    initial={{ opacity: 0, y: 28 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-50px' }}
    transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
    className={className}
    {...rest}
  >
    {children}
  </motion.div>
);
