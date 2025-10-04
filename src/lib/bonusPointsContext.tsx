'use client';

import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { useWalletContext } from './walletContext';
import { saveToLocalStorage, getFromLocalStorage } from './utils';

interface BonusPointsContextType {
  bonusPoints: number;
  totalPurchased: number;
  addBonusPoints: (points: number) => void;
  useBonusPoints: (points: number) => boolean;
  resetBonusPoints: () => void;
  hasBonusPoints: boolean;
}

const BonusPointsContext = createContext<BonusPointsContextType | undefined>(undefined);

const STORAGE_KEY = 'snake_arena_bonus_points';

export const BonusPointsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { publicKey } = useWalletContext();
  const [bonusPoints, setBonusPoints] = useState(0);
  const [totalPurchased, setTotalPurchased] = useState(0);

  // Load bonus points from localStorage when wallet changes
  useEffect(() => {
    if (publicKey) {
      const walletAddress = publicKey.toString();
      const stored = getFromLocalStorage(`${STORAGE_KEY}_${walletAddress}`, { 
        bonusPoints: 0, 
        totalPurchased: 0 
      });
      setBonusPoints(stored.bonusPoints);
      setTotalPurchased(stored.totalPurchased);
    } else {
      setBonusPoints(0);
      setTotalPurchased(0);
    }
  }, [publicKey]);

  // Save to localStorage whenever bonus points change
  useEffect(() => {
    if (publicKey) {
      const walletAddress = publicKey.toString();
      saveToLocalStorage(`${STORAGE_KEY}_${walletAddress}`, {
        bonusPoints,
        totalPurchased
      });
    }
  }, [bonusPoints, totalPurchased, publicKey]);

  const addBonusPoints = (points: number) => {
    setBonusPoints(prev => prev + points);
    setTotalPurchased(prev => prev + points);
  };

  const useBonusPoints = (points: number): boolean => {
    if (bonusPoints >= points) {
      setBonusPoints(prev => prev - points);
      return true;
    }
    return false;
  };

  const resetBonusPoints = () => {
    setBonusPoints(0);
  };

  const hasBonusPoints = useMemo(() => bonusPoints > 0, [bonusPoints]);

  const contextValue = useMemo(() => ({
    bonusPoints,
    totalPurchased,
    addBonusPoints,
    useBonusPoints,
    resetBonusPoints,
    hasBonusPoints,
  }), [bonusPoints, totalPurchased, hasBonusPoints]);

  return (
    <BonusPointsContext.Provider value={contextValue}>
      {children}
    </BonusPointsContext.Provider>
  );
};

export const useBonusPointsContext = () => {
  const context = useContext(BonusPointsContext);
  if (context === undefined) {
    throw new Error('useBonusPointsContext must be used within a BonusPointsProvider');
  }
  return context;
};
