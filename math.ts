
import { Point } from '../types';

export const getDistance = (p1: Point, p2: Point) => {
  return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
};

export const getAngle = (p1: Point, p2: Point) => {
  return Math.atan2(p2.y - p1.y, p2.x - p1.x);
};

export const moveTowards = (current: Point, target: Point, step: number): Point => {
  const dist = getDistance(current, target);
  if (dist <= step) return { ...target };
  const angle = getAngle(current, target);
  return {
    x: current.x + Math.cos(angle) * step,
    y: current.y + Math.sin(angle) * step
  };
};

export const generateId = () => Math.random().toString(36).substr(2, 9);
