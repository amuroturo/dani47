import { useState, useEffect } from "react";
import { Shell } from "@/components/layout/Shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Target, Loader2, TrendingUp, Clock, Sparkles, AlertTriangle, BarChart3 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Analysis {
  id: number;
  platform: string;
  profileUrl: string;
  status: string;
  createdAt: string;
}

interface Report {
  topPerformingContent: string;
  postingFrequency: string;
  commonHooks: string;
  contentGaps: string;
  recommendedStrategy: string;
  summary: string;
}

export default function CompetitorAnalysis() {
  const [platform, setPlatform] = useState("youtube");
  const [profileUrl, setProfileUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [selectedReport, setSelectedReport] = useState<{ analysis: Analysis; report: Report } | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetch("/api/competitor/analyses")
      .then((r) => r.json())
      .then(setAnalyses)
      .catch(() => {});
  }, []);

  const handleAnalyze = async () => {
    if (!profileUrl) return;
    setLoading(true);
    try {
      const res = await fetch("/api/competitor/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform, profileUrl }),
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedReport(data);
        setAnalyses((prev) => [data.analysis, ...prev]);
        toast({ title: "Analysis complete!" });
      } else {
        const data = await res.json();
        toast({ title: "Error", description: data.error, variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Analysis failed", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const viewReport = async (id: number) => {
    const res = await fetch(`/api/competitor/analyses/${id}`);
    if (res.ok) {
      const data = await res.json();
      setSelectedReport(data);
    }
  };

  const parseJson = (str: string): unknown[] => {
    try { return JSON.parse(str); } catch { return []; }
  };

  return (
    <Shell>
      <div className="flex-1 p-8 pt-6 space-y-6 overflow-y-auto">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Competitor Analysis</h2>
          <p className="text-muted-foreground">Analyze competitors and discover opportunities</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Analyze Competitor
            </CardTitle>
            <CardDescription>Submit a profile URL to generate a comprehensive analysis</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="space-y-2 w-40">
                <Label>Platform</Label>
                <Select value={platform} onValueChange={setPlatform}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="youtube">YouTube</SelectItem>
                    <SelectItem value="instagram">Instagram</SelectItem>
                    <SelectItem value="tiktok">TikTok</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 flex-1">
                <Label>Profile URL</Label>
                <Input
                  value={profileUrl}
                  onChange={(e) => setProfileUrl(e.target.value)}
                  placeholder={`https://${platform}.com/...`}
                />
              </div>
              <div className="flex items-end">
                <Button onClick={handleAnalyze} disabled={loading || !profileUrl} className="gap-2">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <BarChart3 className="h-4 w-4" />}
                  {loading ? "Analyzing..." : "Analyze"}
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

        {selectedReport?.report && !loading && (
          <div className="space-y-4">
            <h3 className="text-xl font-semibold">Analysis Report</h3>
            {selectedReport.report.summary && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm">{selectedReport.report.summary}</p>
                </CardContent>
              </Card>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <TrendingUp className="h-5 w-5 text-primary" />
                    Top Performing Content
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {(parseJson(selectedReport.report.topPerformingContent) as Array<{ title: string; engagement: string; whyItWorks: string }>).map((item, i) => (
                      <div key={i} className="p-3 rounded-lg bg-muted/50 space-y-1">
                        <p className="text-sm font-medium">{item.title}</p>
                        <p className="text-xs text-primary">{item.engagement}</p>
                        <p className="text-xs text-muted-foreground">{item.whyItWorks}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Clock className="h-5 w-5 text-blue-500" />
                    Posting Frequency
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm">{selectedReport.report.postingFrequency}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Sparkles className="h-5 w-5 text-yellow-500" />
                    Common Hooks
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {(parseJson(selectedReport.report.commonHooks) as string[]).map((hook, i) => (
                      <div key={i} className="p-2 rounded-lg bg-muted/50 text-sm italic">"{hook}"</div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <AlertTriangle className="h-5 w-5 text-orange-500" />
                    Content Gaps & Opportunities
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {(parseJson(selectedReport.report.contentGaps) as string[]).map((gap, i) => (
                      <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-muted/50">
                        <span className="text-sm">{gap}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {selectedReport.report.recommendedStrategy && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Recommended Strategy</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm whitespace-pre-wrap">{selectedReport.report.recommendedStrategy}</p>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {analyses.length > 0 && (
          <div>
            <h3 className="text-xl font-semibold mb-4">Past Analyses</h3>
            <div className="space-y-2">
              {analyses.map((a) => (
                <Card key={a.id} className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => viewReport(a.id)}>
                  <CardContent className="flex items-center justify-between py-4">
                    <div className="flex items-center gap-3">
                      <Badge variant="secondary">{a.platform}</Badge>
                      <span className="text-sm truncate max-w-xs">{a.profileUrl}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={a.status === "completed" ? "default" : a.status === "processing" ? "secondary" : "destructive"}>
                        {a.status}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{new Date(a.createdAt).toLocaleDateString()}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </Shell>
  );
}
