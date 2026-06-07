import { useState, useEffect } from "react";
import { Shell } from "@/components/layout/Shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Repeat2, Loader2, Copy, Sparkles, Megaphone } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

interface Generation {
  id: number;
  idea: string;
  platform: string;
  hook: string;
}

interface RepurposedVersion {
  id: number;
  targetPlatform: string;
  hook: string;
  content: string;
  caption: string | null;
  hashtags: string | null;
  cta: string | null;
  platformNotes: string | null;
}

const PLATFORM_LABELS: Record<string, string> = {
  instagram_reel: "Instagram Reel",
  youtube_short: "YouTube Short",
  linkedin_post: "LinkedIn Post",
  facebook_post: "Facebook Post",
  x_thread: "X (Twitter) Thread",
};

function platformLabel(value: string): string {
  return PLATFORM_LABELS[value] ?? value;
}

export default function Repurpose() {
  const [generations, setGenerations] = useState<Generation[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [versions, setVersions] = useState<RepurposedVersion[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingExisting, setLoadingExisting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetch("/api/history?limit=50")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setGenerations(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setVersions([]);
      return;
    }
    setLoadingExisting(true);
    fetch(`/api/repurpose/${selectedId}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setVersions(Array.isArray(data) ? data : []))
      .catch(() => setVersions([]))
      .finally(() => setLoadingExisting(false));
  }, [selectedId]);

  const handleRepurpose = async () => {
    if (!selectedId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/repurpose/${selectedId}`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setVersions(Array.isArray(data) ? data : []);
        toast({ title: "Content repurposed!", description: "Generated platform-specific versions." });
      } else {
        const data = await res.json().catch(() => ({}));
        toast({ title: "Error", description: data.error ?? "Repurposing failed", variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Repurposing failed", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Copied to clipboard" });
    } catch {
      toast({ title: "Copy failed", variant: "destructive" });
    }
  };

  const parseHashtags = (str: string | null): string[] => {
    if (!str) return [];
    try {
      const parsed = JSON.parse(str);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  return (
    <Shell>
      <div className="flex-1 p-6 md:p-8 pt-6 space-y-6 overflow-y-auto">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Auto Repurpose</h2>
          <p className="text-muted-foreground">Turn one generation into platform-ready posts for every channel</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Repeat2 className="h-5 w-5" />
              Repurpose Content
            </CardTitle>
            <CardDescription>Pick a saved generation and adapt it for Instagram, YouTube, LinkedIn, Facebook, and X.</CardDescription>
          </CardHeader>
          <CardContent>
            {generations.length === 0 ? (
              <div className="flex flex-col items-start gap-3 text-sm text-muted-foreground">
                <p>You don't have any generations yet. Create one first to repurpose it.</p>
                <Link href="/generate">
                  <Button className="gap-2">
                    <Sparkles className="h-4 w-4" />
                    Generate content
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="space-y-2 flex-1">
                  <Label>Source Generation</Label>
                  <Select value={selectedId} onValueChange={setSelectedId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a generation to repurpose" />
                    </SelectTrigger>
                    <SelectContent>
                      {generations.map((g) => (
                        <SelectItem key={g.id} value={String(g.id)}>
                          [{g.platform}] {g.idea.slice(0, 60)}
                          {g.idea.length > 60 ? "…" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button onClick={handleRepurpose} disabled={loading || !selectedId} className="gap-2">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Repeat2 className="h-4 w-4" />}
                    {loading ? "Repurposing..." : versions.length > 0 ? "Regenerate" : "Repurpose"}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {(loading || loadingExisting) && (
          <div className="grid gap-4 md:grid-cols-2">
            {[...Array(4)].map((_, i) => (
              <Card key={i}>
                <CardContent className="pt-6">
                  <Skeleton className="h-40 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {!loading && !loadingExisting && versions.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {versions.map((v) => {
              const hashtags = parseHashtags(v.hashtags);
              return (
                <Card key={v.id} className="flex flex-col">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between gap-2 text-lg">
                      <span className="flex items-center gap-2">
                        <Megaphone className="h-5 w-5 text-primary" />
                        {platformLabel(v.targetPlatform)}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 shrink-0"
                        onClick={() =>
                          copy(
                            `${v.hook}\n\n${v.content}\n\n${v.caption ?? ""}\n\n${hashtags.map((h) => `#${h}`).join(" ")}\n\n${v.cta ?? ""}`,
                          )
                        }
                        aria-label="Copy content"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 text-sm">
                    <div>
                      <p className="font-semibold text-muted-foreground uppercase text-xs tracking-wider mb-1">Hook</p>
                      <p>{v.hook}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-muted-foreground uppercase text-xs tracking-wider mb-1">Content</p>
                      <p className="whitespace-pre-wrap">{v.content}</p>
                    </div>
                    {v.caption && (
                      <div>
                        <p className="font-semibold text-muted-foreground uppercase text-xs tracking-wider mb-1">Caption</p>
                        <p className="whitespace-pre-wrap">{v.caption}</p>
                      </div>
                    )}
                    {hashtags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {hashtags.map((h, i) => (
                          <Badge key={i} variant="secondary" className="font-normal">
                            #{h}
                          </Badge>
                        ))}
                      </div>
                    )}
                    {v.cta && (
                      <div>
                        <p className="font-semibold text-muted-foreground uppercase text-xs tracking-wider mb-1">Call to action</p>
                        <p>{v.cta}</p>
                      </div>
                    )}
                    {v.platformNotes && (
                      <div className="rounded-md bg-muted/50 p-3 text-muted-foreground">
                        <p className="font-semibold uppercase text-xs tracking-wider mb-1">Platform notes</p>
                        <p>{v.platformNotes}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </Shell>
  );
}
