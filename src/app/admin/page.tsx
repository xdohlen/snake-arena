'use client';

import { useState, useEffect } from 'react';

interface Winner {
  id: string;
  wallet: string;
  score: number;
  timestamp: number;
  tournamentId: string;
  date: string;
  paid: boolean;
  paymentTxHash: string | null;
}

export default function AdminPanel() {
  const [winners, setWinners] = useState<Winner[]>([]);
  const [loading, setLoading] = useState(true);
  const [unpaidOnly, setUnpaidOnly] = useState(true);

  useEffect(() => {
    fetchWinners();
  }, []);

  const fetchWinners = async () => {
    try {
      const response = await fetch('/api/log-winner');
      const data = await response.json();
      setWinners(data.winners);
    } catch (error) {
      console.error('Error fetching winners:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsPaid = async (winnerId: string, txHash: string) => {
    try {
      // In a real implementation, you'd update the file here
      // For now, just update the local state
      setWinners(prev => prev.map(w => 
        w.id === winnerId 
          ? { ...w, paid: true, paymentTxHash: txHash }
          : w
      ));
      console.log(`Marked winner ${winnerId} as paid with tx: ${txHash}`);
    } catch (error) {
      console.error('Error marking as paid:', error);
    }
  };

  const copyWalletAddress = (wallet: string) => {
    navigator.clipboard.writeText(wallet);
    alert('Wallet address copied to clipboard!');
  };

  const exportUnpaidWinners = () => {
    const unpaid = winners.filter(w => !w.paid);
    const csv = [
      'Wallet Address,Score,Tournament ID,Date,Paid',
      ...unpaid.map(w => `${w.wallet},${w.score},${w.tournamentId},${w.date},No`)
    ].join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `unpaid-winners-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const filteredWinners = unpaidOnly ? winners.filter(w => !w.paid) : winners;

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white p-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold text-[#00ff41] mb-8">🏆 Admin Panel</h1>
          <div className="text-center">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-[#00ff41] mb-8">🏆 Admin Panel - $SOLNAKE Winners</h1>
        
        {/* Controls */}
        <div className="bg-black/40 border border-[#00ff41]/30 rounded-lg p-6 mb-8 neon-border">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={unpaidOnly}
                  onChange={(e) => setUnpaidOnly(e.target.checked)}
                  className="w-4 h-4"
                />
                <span className="text-[#00ff41]">Show unpaid only ({winners.filter(w => !w.paid).length})</span>
              </label>
              <button
                onClick={fetchWinners}
                className="px-4 py-2 bg-[#00ff41] hover:bg-[#00ff41]/80 text-black rounded-lg font-medium"
              >
                🔄 Refresh
              </button>
            </div>
            <button
              onClick={exportUnpaidWinners}
              className="px-4 py-2 bg-[#00ffff] hover:bg-[#00ffff]/80 text-black rounded-lg font-medium"
            >
              📊 Export CSV
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-black/40 border border-[#00ff41]/30 rounded-lg p-6 neon-border">
            <h3 className="text-lg font-bold text-[#00ff41] mb-2">Total Winners</h3>
            <div className="text-3xl font-bold text-white">{winners.length}</div>
          </div>
          <div className="bg-black/40 border border-[#ff0066]/30 rounded-lg p-6 neon-border">
            <h3 className="text-lg font-bold text-[#ff0066] mb-2">Unpaid</h3>
            <div className="text-3xl font-bold text-white">{winners.filter(w => !w.paid).length}</div>
          </div>
          <div className="bg-black/40 border border-[#00ffff]/30 rounded-lg p-6 neon-border">
            <h3 className="text-lg font-bold text-[#00ffff] mb-2">Paid</h3>
            <div className="text-3xl font-bold text-white">{winners.filter(w => w.paid).length}</div>
          </div>
        </div>

        {/* Winners List */}
        <div className="bg-black/40 border border-[#00ff41]/30 rounded-lg p-6 neon-border">
          <h2 className="text-xl font-bold text-[#00ff41] mb-6">
            {unpaidOnly ? 'Unpaid Winners' : 'All Winners'} ({filteredWinners.length})
          </h2>
          
          {filteredWinners.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              {unpaidOnly ? 'No unpaid winners!' : 'No winners yet!'}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredWinners.map((winner) => (
                <div key={winner.id} className={`p-4 rounded-lg border ${
                  winner.paid 
                    ? 'bg-green-900/20 border-green-500/30' 
                    : 'bg-red-900/20 border-red-500/30'
                }`}>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                    <div>
                      <div className="text-sm text-gray-400">Wallet</div>
                      <div className="font-mono text-sm break-all">{winner.wallet}</div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-400">Score</div>
                      <div className="font-bold text-[#00ff41]">{winner.score}</div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-400">Date</div>
                      <div className="text-sm">{new Date(winner.date).toLocaleDateString()}</div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => copyWalletAddress(winner.wallet)}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm"
                      >
                        📋 Copy
                      </button>
                      {!winner.paid && (
                        <button
                          onClick={() => {
                            const txHash = prompt('Enter transaction hash:');
                            if (txHash) {
                              markAsPaid(winner.id, txHash);
                            }
                          }}
                          className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-sm"
                        >
                          ✅ Mark Paid
                        </button>
                      )}
                    </div>
                  </div>
                  {winner.paymentTxHash && (
                    <div className="mt-2 text-sm text-green-400">
                      ✅ Paid: {winner.paymentTxHash}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Instructions */}
        <div className="mt-8 bg-black/40 border border-[#00ffff]/30 rounded-lg p-6 neon-border">
          <h3 className="text-lg font-bold text-[#00ffff] mb-4">📋 Instructions</h3>
          <div className="space-y-2 text-sm text-gray-300">
            <p>1. <strong>Check unpaid winners</strong> - Review the list above</p>
            <p>2. <strong>Send SOL rewards</strong> - Transfer SOL to winner wallet addresses</p>
            <p>3. <strong>Mark as paid</strong> - Click "Mark Paid" and enter transaction hash</p>
            <p>4. <strong>Export CSV</strong> - Download unpaid winners for external tracking</p>
            <p>5. <strong>Refresh</strong> - Update the list to see new winners</p>
          </div>
        </div>
      </div>
    </div>
  );
}
