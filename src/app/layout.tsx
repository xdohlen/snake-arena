import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import WalletContextProvider from "@/providers/WalletProvider";
import { WalletContextProvider as CustomWalletContextProvider } from "@/lib/walletContext";
import { TokenContextProvider } from "@/lib/tokenContext";
import { BonusPointsProvider } from "@/lib/bonusPointsContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

        export const metadata: Metadata = {
          title: "Snake Arena - Play-to-Earn Snake Game",
          description: "Compete in Snake Arena and win crypto prizes! Connect your Solana wallet and climb the leaderboard.",
        };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
            <html lang="en">
              <body
                className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen relative overflow-x-hidden`}
              >
                <div className="matrix-rain"></div>
                <WalletContextProvider>
                  <CustomWalletContextProvider>
                    <TokenContextProvider>
                      <BonusPointsProvider>
                        {children}
                      </BonusPointsProvider>
                    </TokenContextProvider>
                  </CustomWalletContextProvider>
                </WalletContextProvider>
      </body>
    </html>
  );
}
