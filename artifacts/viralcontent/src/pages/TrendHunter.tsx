import { useState, useEffect } from "react";
import { Shell } from "@/components/layout/Shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, Search, Lightbulb, Hash, Loader2, Sparkles, ArrowUpRight, Flame } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface TrendResult {
  id: number;
  source: string;
  category: string | null;
  trendingTopics: string;
  trendingKeywords: string;
  contentIdeas: string;
  hooks: string;
  hashtags: string;
}

export default function TrendHunter() {
  const [source, setSource] = useState("youtube");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrendResult | null>(null);
  const [pastTrends, setPastTrends] = useState<TrendResult[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    fetch("/api/trends")
      .then((r) => r.json())
      .then(setPastTrends)
      .catch(() => {});
  }, []);

  const handleResearch = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/trends/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, category: category || undefined }),
      });
      if (res.ok) {
        const data = await res.json();
        setResult(data);
        toast({ title: "Trend research complete!" });
      } else {
        const data = await res.json();
        toast({ title: "Error", description: data.error, variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Research failed", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const parseJson = (str: string): string[] => {
    try { return JSON.parse(str); } catch { return []; }
  };

  return (
    <Shell>
      <div className="flex-1 p-8 pt-6 space-y-6 overflow-y-auto">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">AI Trend Hunter</h2>
          <p className="text-muted-foreground">Discover trending topics, keywords, and content ideas</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              Research Trends
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="space-y-2 flex-1">
                <Label>Source Platform</Label>
                <Select value={source} onValueChange={setSource}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="youtube">YouTube</SelectItem>
                    <SelectItem value="google_trends">Google Trends</SelectItem>
                    <SelectItem value="tiktok">TikTok</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 flex-1">
                <Label>Category / Niche (optional)</Label>
                <Input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="e.g., fitness, tech, cooking"
                />
              </div>
              <div className="flex items-end">
                <Button onClick={handleResearch} disabled={loading} className="gap-2">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Flame className="h-4 w-4" />}
                  {loading ? "Researching..." : "Research"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {loading && (
          <div className="grid gap-4 md:grid-cols-2">
            {[...Array(4)].map((_, i) => (
              <Card key={i}><CardContent className="pt-6"><Skeleton className="h-32 w-full" /></CardContent></Card>
            ))}
          </div>
        )}

        {result && !loading && (
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Trending Topics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {(result.trendingTopics ? parseJson(typeof result.trendingTopics === "string" ? result.trendingTopics : JSON.stringify(result.trendingTopics)) : []).map((topic, i) => (
                    <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                      <ArrowUpRight className="h-4 w-4 text-primary shrink-0" />
                      <span className="text-sm">{topic}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Lightbulb className="h-5 w-5 text-yellow-500" />
                  Content Ideas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {(result.contentIdeas ? parseJson(typeof result.contentIdeas === "string" ? result.contentIdeas : JSON.stringify(result.contentIdeas)) : []).map((idea, i) => (
                    <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-muted/50">
                      <Sparkles className="h-4 w-4 text-yellow-500 shrink-0 mt-0.5" />
                      <span className="text-sm">{idea}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Sparkles className="h-5 w-5 text-orange-500" />
                  Viral Hooks
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {(result.hooks ? parseJson(typeof result.hooks === "string" ? result.hooks : JSON.stringify(result.hooks)) : []).map((hook, i) => (
                    <div key={i} className="p-2 rounded-lg bg-muted/50 text-sm italic">
                      "{hook}"
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Hash className="h-5 w-5 text-blue-500" />
                  Trending Hashtags
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {(result.hashtags ? parseJson(typeof result.hashtags === "string" ? result.hashtags : JSON.stringify(result.hashtags)) : []).map((tag, i) => (
                    <Badge key={i} variant="secondary">#{tag}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </Shell>
  );
}
