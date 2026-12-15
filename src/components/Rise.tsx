import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { motion, useReducedMotion } from '@/theme/motion';

/** Fades content in while it slides up a little. `index` staggers rows in a list. */
export function Rise({ children, index = 0 }: { children: React.ReactNode; index?: number }) {
  const reduced = useReducedMotion();
  // Rows further down appear at once, so scrolling never waits on an animation.
  const still = reduced || index >= motion.maxStaggered;
  const [progress] = useState(() => new Animated.Value(still ? 1 : 0));

  useEffect(() => {
    if (still) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: motion.enter,
      delay: index * motion.stagger,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, still, index]);

  return (
    <Animated.View
      style={{
        opacity: progress,
        transform: [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [motion.rise, 0],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}
