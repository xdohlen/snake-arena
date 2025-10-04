import { NextResponse } from 'next/server';
import { writeFile, readFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

const WINNERS_FILE = path.join(process.cwd(), 'data', 'winners.json');

// Ensure data directory exists
async function ensureDataDir() {
  const dataDir = path.dirname(WINNERS_FILE);
  if (!existsSync(dataDir)) {
    await mkdir(dataDir, { recursive: true });
  }
}

export async function POST(request: Request) {
  try {
    const { wallet, score, timestamp, tournamentId } = await request.json();

    if (!wallet || typeof score !== 'number') {
      return NextResponse.json({ success: false, message: 'Invalid data' }, { status: 400 });
    }

    await ensureDataDir();

    // Read existing winners
    let winners = [];
    try {
      if (existsSync(WINNERS_FILE)) {
        const data = await readFile(WINNERS_FILE, 'utf8');
        winners = JSON.parse(data);
      }
    } catch (error) {
      console.error('Error reading winners file:', error);
    }

    // Add new winner
    const winner = {
      id: `winner_${Date.now()}`,
      wallet,
      score,
      timestamp,
      tournamentId,
      date: new Date().toISOString(),
      paid: false,
      paymentTxHash: null
    };

    winners.push(winner);

    // Save winners
    await writeFile(WINNERS_FILE, JSON.stringify(winners, null, 2));

    console.log('✅ Winner logged:', winner);

    // Send notification (you can customize this)
    await sendWinnerNotification(winner);

    return NextResponse.json({ success: true, winner });

  } catch (error) {
    console.error('Error logging winner:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}

export async function GET() {
  try {
    await ensureDataDir();

    if (!existsSync(WINNERS_FILE)) {
      return NextResponse.json({ winners: [] });
    }

    const data = await readFile(WINNERS_FILE, 'utf8');
    const winners = JSON.parse(data);

    return NextResponse.json({ winners });

  } catch (error) {
    console.error('Error reading winners:', error);
    return NextResponse.json({ winners: [] });
  }
}

async function sendWinnerNotification(winner: { wallet: string; score: number; tournamentId: string; date: string }) {
  // Simple console notification - you can replace with email/SMS
  console.log('\n🏆 NEW TOURNAMENT WINNER!');
  console.log('=' .repeat(50));
  console.log(`Wallet: ${winner.wallet}`);
  console.log(`Score: ${winner.score}`);
  console.log(`Tournament: ${winner.tournamentId}`);
  console.log(`Date: ${winner.date}`);
  console.log('=' .repeat(50));
  console.log('ACTION NEEDED: Send SOL reward to winner');
  console.log('');

  // TODO: Add email notification here
  // You can use services like:
  // - Nodemailer for email
  // - Twilio for SMS
  // - Discord webhook for Discord notifications
}
