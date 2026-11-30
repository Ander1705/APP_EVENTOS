import { motion } from './theme/tokens';

export type SwipeDecision = 'complete' | 'cancel' | 'none';

export function swipeDecision(
  translationX: number,
  velocityX: number,
  width: number,
): SwipeDecision {
  'worklet';
  const { distanceRatio, flickVelocity, minFlickDistance, counterVelocity } = motion.swipe;
  if (
    (translationX > distanceRatio * width && velocityX > -counterVelocity) ||
    (translationX > minFlickDistance && velocityX > flickVelocity)
  )
    return 'complete';
  if (
    (translationX < -distanceRatio * width && velocityX < counterVelocity) ||
    (translationX < -minFlickDistance && velocityX < -flickVelocity)
  )
    return 'cancel';
  return 'none';
}
