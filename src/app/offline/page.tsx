import Link from "next/link";
import { WifiOff } from "lucide-react";

export default function Offline() {
  return (
    <div className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <WifiOff className="mx-auto size-10 text-muted" />
        <h1 className="mt-4 font-display text-4xl">You&apos;re offline</h1>
        <p className="mt-2 max-w-sm text-muted">Pages you opened before are still available from cache. Leaf scans you take now are queued and uploaded when you reconnect.</p>
        <Link href="/dashboard" className="mt-6 inline-flex rounded-full bg-forest px-5 h-10 items-center text-sm text-cream">Open cached dashboard</Link>
      </div>
    </div>
  );
}
