import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Utility functions for game logic
export function getRandomPosition(maxX: number, maxY: number, gridSize: number) {
  return {
    x: Math.floor(Math.random() * maxX) * gridSize,
    y: Math.floor(Math.random() * maxY) * gridSize,
  };
}

export function isPositionEqual(pos1: { x: number; y: number }, pos2: { x: number; y: number }) {
  return pos1.x === pos2.x && pos1.y === pos2.y;
}

export function formatWalletAddress(address: string, chars = 4) {
  if (!address) return '';
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

export function formatWalletAddressFull(address: string) {
  if (!address) return '';
  return `${address.slice(0, 8)}...${address.slice(-8)}`;
}

export function formatSOL(amount: number, decimals = 4) {
  return amount.toFixed(decimals);
}

export function formatScore(score: number) {
  return score.toLocaleString();
}

// Local storage helpers
export function saveToLocalStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error('Failed to save to localStorage:', error);
  }
}

export function getFromLocalStorage<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error('Failed to read from localStorage:', error);
    return defaultValue;
  }
}
