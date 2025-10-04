'use client';

import MainLayout from '@/components/MainLayout';
import SimpleSnakeGame from '@/components/SimpleSnakeGame';
import Leaderboard from '@/components/Leaderboard';
import PrizePool from '@/components/PrizePool';
import GameModal from '@/components/GameModal';
import GameSessionTracker from '@/components/GameSessionTracker';
import PersonalStats from '@/components/PersonalStats';
import BonusPointsStore from '@/components/BonusPointsStore';
import TournamentWinnerModal from '@/components/TournamentWinnerModal';
import { useState, useEffect } from 'react';
import { useWalletContext } from '@/lib/walletContext';
import { useLeaderboard } from '@/lib/useLeaderboard';
import { tournamentService, TournamentWinner } from '@/lib/tournamentService';

export default function Home() {
  const { isConnected, publicKey } = useWalletContext();
  const { gameStats } = useLeaderboard();
  const [currentScore, setCurrentScore] = useState(0);
  const [isGameActive, setIsGameActive] = useState(false);
  const [showGameModal, setShowGameModal] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [gameDuration, setGameDuration] = useState(0);
  const [lastSession, setLastSession] = useState<unknown>(null);
  const [showWinnerModal, setShowWinnerModal] = useState(false);
  const [currentWinner, setCurrentWinner] = useState<TournamentWinner | null>(null);

  const handleScoreUpdate = (score: number) => {
    setCurrentScore(score);
  };

  const handleGameStart = () => {
    setIsGameActive(true);
    setCurrentScore(0);
            // Start the game using the exposed function with bonus points if available
            if ((window as unknown as { startSnakeGame?: (useBonus: boolean) => void }).startSnakeGame) {
              (window as unknown as { startSnakeGame: (useBonus: boolean) => void }).startSnakeGame(true); // Always try to use bonus points
            }
  };

  const handleGameOver = (score: number, duration: number = 0) => {
    setIsGameActive(false);
    setFinalScore(score);
    setGameDuration(duration);
    setShowGameModal(true);
  };

  const handleSessionComplete = (session: unknown) => {
    setLastSession(session);
    console.log('Session completed:', session);
  };

  const handlePlayAgain = () => {
    setShowGameModal(false);
    setCurrentScore(0);
    setIsGameActive(false);
  };

  const handleCloseModal = () => {
    setShowGameModal(false);
  };

  // Tournament winner detection
  useEffect(() => {
    const unsubscribe = tournamentService.subscribeToWinners((winner) => {
      console.log('🎉 WINNER MODAL TRIGGERED:', winner);
      setCurrentWinner(winner);
      setShowWinnerModal(true);
    });

    return unsubscribe;
  }, []);



  return (
            <MainLayout>
              {/* Title Banner */}
              <div className="text-center mb-8">
                <h1 className="text-3xl md:text-4xl font-bold text-[#00ff41] mb-2 neon-text">
                  🎮 PLAY SNAKE · WIN CREATOR REWARDS 🎮
                </h1>
                <p className="text-lg md:text-xl text-[#00ffff] neon-text">
                  Every $SOLNAKE trade funds your prizes. Battle every 30 minutes!
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Game Section */}
        <div className="lg:col-span-2 space-y-8">
                  <div className="bg-black/40 border border-[#00ff41]/30 rounded-lg p-6 neon-border">
                    <div className="text-center mb-6">
                      <h2 className="text-2xl font-bold text-[#00ff41] mb-2 neon-text">Game Arena</h2>
                        {!isConnected && (
                        <div className="bg-[#ff0066]/10 border border-[#ff0066]/30 rounded-lg p-4 mb-4 neon-glow-blue">
                          <div className="text-[#ff0066] font-medium mb-2 neon-text">
                            ⚠️ Wallet Required
                          </div>
                          <div className="text-sm text-[#00ff41]/80">
                            Connect your Solana wallet to play and compete for $SOLNAKE prizes
                          </div>
                        </div>
                      )}
                    </div>
            
                    <SimpleSnakeGame 
                      onScoreUpdate={handleScoreUpdate}
                      onGameOver={handleGameOver}
                    />
                    
                    {/* Pay-to-Win Section - Right under game */}
                    {isConnected && (
                      <div className="mt-6">
                        <BonusPointsStore />
                      </div>
                    )}
                    
                    {/* Game Session Tracker */}
                    <GameSessionTracker
                      isGameActive={isGameActive}
                      currentScore={currentScore}
                      onSessionComplete={handleSessionComplete}
                    />
            
          </div>
        </div>

        {/* Sidebar */}
                <div className="space-y-6">
                  <PrizePool 
                    playerCount={gameStats.activePlayers} 
                    isConnected={isConnected}
                  />
          
          <Leaderboard 
            currentScore={currentScore}
            isGameActive={isGameActive}
            currentWallet={publicKey?.toString()}
          />
          
                  {isConnected && (
                    <>
                      <PersonalStats />
                    </>
                  )}
        </div>
              </div>



              {/* Features Section */}
              <div className="mt-16 bg-black/40 border border-[#00ff41]/30 rounded-lg p-8 neon-border">
                <h2 className="text-2xl font-bold text-center text-[#00ff41] mb-8 neon-text">
                  🎮 How It Works
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="text-center">
                    <div className="text-4xl mb-4 neon-text">🔗</div>
                    <h3 className="text-xl font-bold text-[#00ff41] mb-2 neon-text">Connect Wallet</h3>
                    <p className="text-[#00ff41]/80">
                      Connect your Solana wallet (Phantom, Solflare) to win $SOLNAKE volume rewards
                    </p>
                  </div>
                  <div className="text-center">
                    <div className="text-4xl mb-4 neon-text">🎮</div>
                    <h3 className="text-xl font-bold text-[#00ffff] mb-2 neon-text">Play Snake</h3>
                    <p className="text-[#00ff41]/80">
                      Play the classic snake game with modern controls and compete for high scores
                    </p>
                  </div>
                  <div className="text-center">
                    <div className="text-4xl mb-4 neon-text">🏆</div>
                    <h3 className="text-xl font-bold text-[#ff0066] mb-2 neon-text">Win $SOLNAKE Rewards</h3>
                    <p className="text-[#00ff41]/80">
                      Climb the leaderboard and win SOL from $SOLNAKE volume every 30 minutes
                    </p>
                  </div>
                </div>
              </div>

              {/* Game Over Modal */}
              <GameModal
                isOpen={showGameModal}
                onClose={handleCloseModal}
                finalScore={finalScore}
                onPlayAgain={handlePlayAgain}
              />

              {/* Tournament Winner Modal */}
              {currentWinner && (
                <TournamentWinnerModal
                  isOpen={showWinnerModal}
                  onClose={() => {
                    setShowWinnerModal(false);
                    setCurrentWinner(null);
                  }}
                  winner={currentWinner}
                />
              )}

    </MainLayout>
  );
}
