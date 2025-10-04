'use client';

import { useState, useCallback, useEffect } from 'react';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { PaymentService, PAYMENT_PACKAGES } from '@/lib/paymentService';
import { formatSOL } from '@/lib/utils';
import { useBonusPointsContext } from '@/lib/bonusPointsContext';
import { getSolanaMonitor } from '@/lib/solanaMonitor';

interface BonusPointsStoreProps {
  onPurchaseComplete?: (bonusPoints: number) => void;
}

export default function BonusPointsStore({ onPurchaseComplete }: BonusPointsStoreProps) {
  const { publicKey, signTransaction, sendTransaction } = useWallet();
  const { connection } = useConnection();
  const { addBonusPoints } = useBonusPointsContext();
  const [loading, setLoading] = useState(false);
  const [customAmount, setCustomAmount] = useState(0.05);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<number | null>(null);
  const [showPaymentInstructions, setShowPaymentInstructions] = useState(false);
  const [pendingPayment, setPendingPayment] = useState<{amount: number, points: number} | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<'waiting' | 'checking' | 'verified' | 'failed'>('waiting');
  const [verificationAttempts, setVerificationAttempts] = useState(0);

  const paymentService = new PaymentService(connection);

  const handlePurchase = useCallback((solAmount: number) => {
    const bonusPoints = paymentService.getBonusPointsForAmount(solAmount);
    setPendingPayment({ amount: solAmount, points: bonusPoints });
    setShowPaymentInstructions(true);
    setSelectedPackage(null);
    setPaymentStatus('waiting');
    setVerificationAttempts(0);
    
    // Start monitoring for automatic payment detection
    if (publicKey) {
      const monitor = getSolanaMonitor(connection);
      monitor.addWalletMonitor(publicKey.toString(), (payment) => {
        if (Math.abs(payment.amount - solAmount) < 0.001) {
          console.log('Payment detected automatically:', payment);
          setPaymentStatus('verified');
          addBonusPoints(payment.bonusPoints);
          onPurchaseComplete?.(payment.bonusPoints);
          
          // Clean up
          setTimeout(() => {
            setShowPaymentInstructions(false);
            setPendingPayment(null);
            setPaymentStatus('waiting');
            monitor.removeWalletMonitor(publicKey.toString());
          }, 3000);
        }
      });
    }
  }, [publicKey, connection, addBonusPoints, onPurchaseComplete]);

  const handlePaymentComplete = useCallback(async () => {
    if (pendingPayment && publicKey) {
      setPaymentStatus('checking');
      setVerificationAttempts(prev => prev + 1);
      
      try {
        const response = await fetch('/api/verify-payment', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            walletAddress: publicKey.toString(),
            expectedAmount: pendingPayment.amount
          }),
        });

        const result = await response.json();

        if (result.success) {
          setPaymentStatus('verified');
          addBonusPoints(pendingPayment.points);
          onPurchaseComplete?.(pendingPayment.points);
          
          // Clean up
          setTimeout(() => {
            setShowPaymentInstructions(false);
            setPendingPayment(null);
            setPaymentStatus('waiting');
            setVerificationAttempts(0);
          }, 3000);
          
          alert(`Successfully purchased ${pendingPayment.points} bonus points! Payment verified.`);
        } else {
          setPaymentStatus('failed');
          if (verificationAttempts < 3) {
            setTimeout(() => {
              setPaymentStatus('waiting');
            }, 2000);
            alert(`Payment not found yet. Please wait a moment and try again. (Attempt ${verificationAttempts + 1}/3)`);
          } else {
            alert('Payment verification failed after multiple attempts. Please contact support.');
          }
        }
      } catch (error) {
        console.error('Payment verification error:', error);
        setPaymentStatus('failed');
        alert('Error verifying payment. Please try again.');
      }
    }
  }, [pendingPayment, publicKey, addBonusPoints, onPurchaseComplete, verificationAttempts]);

  const handlePackageSelect = (index: number) => {
    setSelectedPackage(index);
    setShowCustomInput(false);
  };

  const handleCustomPurchase = () => {
    if (customAmount > 0) {
      handlePurchase(customAmount);
    }
  };

  if (!publicKey) {
    return (
      <div className="bg-black/40 border border-[#ff0066]/30 rounded-lg p-6 neon-border">
        <h3 className="text-xl font-bold text-[#ff0066] mb-4 neon-text">💰 Buy Bonus Points</h3>
        <div className="text-center text-gray-400">
          Connect your wallet to purchase bonus points and start with extra score!
        </div>
      </div>
    );
  }

  return (
            <div className="bg-black/40 border border-[#ff0066]/30 rounded-lg p-6 neon-border">
              <h3 className="text-xl font-bold text-[#ff0066] mb-4 neon-text">💰 Buy Bonus Points</h3>
              <p className="text-sm text-[#ff0066]/80 mb-6">
        Start your game with bonus points! Choose from our value packages.
      </p>
      
      {!showPaymentInstructions && (
              <div className="mb-4 p-3 bg-[#ff0066]/10 border border-[#ff0066]/30 rounded-lg">
                  <div className="text-xs text-[#ff0066]/80 text-center">
                    💳 Send SOL to: BuEJgsAn4dgtHorTzk1CusGVz5xjCyQp4Z4R1uK2WoXL
                    <br />
                    🔄 Payment will be detected automatically, or click "I Paid" to verify manually
                  </div>
                </div>
      )}

      {showPaymentInstructions && pendingPayment && (
        <div className="mb-4 p-4 bg-[#00ff41]/10 border border-[#00ff41]/30 rounded-lg">
          <div className="text-center">
            <h4 className="text-lg font-bold text-[#00ff41] mb-3 neon-text">
              📝 Payment Instructions
            </h4>
            <div className="space-y-2">
              <div className="text-sm text-[#00ff41]/80">
                Send <strong>{formatSOL(pendingPayment.amount)} SOL</strong> to:
              </div>
              <div className="bg-black/20 border border-[#00ff41]/30 rounded p-2 font-mono text-xs break-all">
                BuEJgsAn4dgtHorTzk1CusGVz5xjCyQp4Z4R1uK2WoXL
              </div>
              <div className="text-xs text-[#00ff41]/60">
                You will receive <strong>{pendingPayment.points} bonus points</strong>
              </div>
            </div>
                    <div className="mt-4 flex gap-2 justify-center">
                      <button
                        onClick={handlePaymentComplete}
                        disabled={paymentStatus === 'checking' || paymentStatus === 'verified'}
                        className={`px-4 py-2 font-bold rounded-lg transition-all duration-200 transform hover:scale-105 ${
                          paymentStatus === 'verified' 
                            ? 'bg-green-600 text-white' 
                            : paymentStatus === 'checking'
                            ? 'bg-yellow-600 text-white cursor-not-allowed'
                            : paymentStatus === 'failed'
                            ? 'bg-red-600 hover:bg-red-700 text-white'
                            : 'bg-gradient-to-r from-[#00ff41] to-[#00ffff] hover:from-[#33ff66] hover:to-[#33ffff] text-black neon-glow'
                        }`}
                      >
                        {paymentStatus === 'verified' && '✅ Payment Verified!'}
                        {paymentStatus === 'checking' && '⏳ Verifying...'}
                        {paymentStatus === 'failed' && `🔄 Try Again (${verificationAttempts}/3)`}
                        {paymentStatus === 'waiting' && '✅ I Paid'}
                      </button>
                      <button
                        onClick={() => {
                          setShowPaymentInstructions(false);
                          setPendingPayment(null);
                          setPaymentStatus('waiting');
                          setVerificationAttempts(0);
                          if (publicKey) {
                            const monitor = getSolanaMonitor(connection);
                            monitor.removeWalletMonitor(publicKey.toString());
                          }
                        }}
                        className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white font-bold rounded-lg transition-all duration-200"
                      >
                        ❌ Cancel
                      </button>
                    </div>
                    
                    {paymentStatus === 'checking' && (
                      <div className="mt-2 text-center">
                        <div className="text-sm text-[#00ff41]/80">
                          🔍 Checking blockchain for your payment...
                        </div>
                      </div>
                    )}
                    
                    {paymentStatus === 'verified' && (
                      <div className="mt-2 text-center">
                        <div className="text-sm text-green-400 font-medium">
                          🎉 Payment confirmed! Bonus points added to your account.
                        </div>
                      </div>
                    )}
          </div>
        </div>
      )}

      {/* Quick Purchase Packages */}
      {!showPaymentInstructions && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
        {PAYMENT_PACKAGES.map((pkg, index) => (
          <button
            key={index}
            onClick={() => handlePackageSelect(index)}
            disabled={loading}
            className={`p-3 rounded-lg border transition-all duration-200 ${
              selectedPackage === index
                ? 'border-[#ff0066] bg-[#ff0066]/10 neon-glow'
                : 'border-[#ff0066]/30 hover:border-[#ff0066]/50 hover:bg-[#ff0066]/5'
            } ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <div className="text-center">
              <div className="text-lg font-bold text-[#ff0066] neon-text">
                {pkg.points}
              </div>
              <div className="text-xs text-[#ff0066]/80">points</div>
              <div className="text-sm text-white font-medium">
                {formatSOL(pkg.sol)} SOL
              </div>
            </div>
          </button>
        ))}
        </div>
      )}

      {/* Custom Amount */}
      {!showPaymentInstructions && (
        <div className="mb-4">
        <button
          onClick={() => setShowCustomInput(!showCustomInput)}
          className="w-full p-3 border border-[#ff0066]/30 hover:border-[#ff0066]/50 rounded-lg transition-colors text-[#ff0066] hover:bg-[#ff0066]/5"
        >
          {showCustomInput ? 'Hide' : 'Custom Amount'}
        </button>
        
        {showCustomInput && (
          <div className="mt-3 p-4 bg-black/20 border border-[#ff0066]/20 rounded-lg">
            <div className="flex gap-2 mb-3">
              <input
                type="number"
                value={customAmount}
                onChange={(e) => setCustomAmount(Math.max(0.05, parseFloat(e.target.value) || 0.05))}
                min={0.05}
                max={0.5}
                step={0.05}
                className="flex-1 p-2 bg-gray-800 border border-[#ff0066]/30 rounded text-white focus:outline-none focus:border-[#ff0066]"
                placeholder="SOL amount"
              />
              <button
                onClick={handleCustomPurchase}
                disabled={loading || customAmount < 0.05}
                className="px-4 py-2 bg-[#ff0066] hover:bg-[#ff0066]/80 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? '...' : 'Buy'}
              </button>
            </div>
            <div className="text-sm text-[#ff0066]/80">
              {customAmount > 0 && (
                <span>
                  {paymentService.getBonusPointsForAmount(customAmount)} bonus points
                </span>
              )}
            </div>
          </div>
        )}
        </div>
      )}

      {/* Purchase Button */}
      {!showPaymentInstructions && selectedPackage !== null && (
        <button
          onClick={() => handlePurchase(PAYMENT_PACKAGES[selectedPackage].sol)}
          className="w-full p-4 bg-gradient-to-r from-[#ff0066] to-[#ff0066]/80 hover:from-[#ff0066]/90 hover:to-[#ff0066]/70 text-white font-bold rounded-lg transition-all duration-200 transform hover:scale-105 neon-glow"
        >
          Buy {PAYMENT_PACKAGES[selectedPackage].points} Points - {formatSOL(PAYMENT_PACKAGES[selectedPackage].sol)} SOL
        </button>
      )}

        {/* Info */}
        <div className="mt-4 p-3 bg-black/20 border border-[#ff0066]/20 rounded-lg">
          <div className="text-xs text-[#ff0066]/70 text-center">
            💡 Bonus points are added to your starting score when you begin a new game<br/>
            🎯 Maximum 1200 bonus points per game
          </div>
        </div>
    </div>
  );
}
