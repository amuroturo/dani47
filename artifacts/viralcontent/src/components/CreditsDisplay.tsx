import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Coins } from "lucide-react";

export function CreditsDisplay() {
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/credits")
      .then((r) => r.json())
      .then((data) => setBalance(data.balance))
      .catch(() => {});

    const interval = setInterval(() => {
      fetch("/api/credits")
        .then((r) => r.json())
        .then((data) => setBalance(data.balance))
        .catch(() => {});
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  if (balance === null) return null;

  return (
    <Badge variant="outline" className="gap-1.5 py-1 px-2.5">
      <Coins className="h-3.5 w-3.5 text-yellow-500" />
      <span className="text-xs font-medium">{balance} credits</span>
    </Badge>
  );
}
