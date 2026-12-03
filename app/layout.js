import { Libre_Franklin } from "next/font/google";
import { DemoProvider } from "@/components/demo-state";
import { MotionProvider } from "@/components/motion-provider";
import { PrivacyGate } from "@/components/privacy-gate";
import "./globals.css";

const libreFranklin = Libre_Franklin({ subsets: ["latin", "latin-ext"], variable: "--font-libre-franklin" });

export const metadata = {
  title: { default: "PH-UCRS", template: "%s | PH-UCRS" },
  description: "Philippine Universal Credit Record System, a student prototype by Czarina Castor and group.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={libreFranklin.variable}>
      <body>
        <MotionProvider>
          <DemoProvider>{children}</DemoProvider>
          <PrivacyGate />
        </MotionProvider>
      </body>
    </html>
  );
}
