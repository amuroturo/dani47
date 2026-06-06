import { useState, useRef, useEffect } from "react";
import { Shell } from "@/components/layout/Shell";
import { useGetGeneration, getGetGenerationQueryKey, useUpdateGeneration } from "@workspace/api-client-react";
import { useLocation, useParams, Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Save, Copy, FileText, Download, Check, Video, MessageSquare, Hash, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Scene } from "@workspace/api-client-react";

export default function HistoryDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: item, isLoading, error } = useGetGeneration(id, {
    query: { enabled: !!id, queryKey: getGetGenerationQueryKey(id) }
  });

  const updateMutation = useUpdateGeneration();

  const [hook, setHook] = useState("");
  const [script, setScript] = useState("");
  const [caption, setCaption] = useState("");
  const [copied, setCopied] = useState(false);

  const initRef = useRef<number | null>(null);

  useEffect(() => {
    if (item && initRef.current !== id) {
      initRef.current = id;
      setHook(item.hook);
      setScript(item.script);
      setCaption(item.caption);
    }
  }, [item, id]);

  const handleSave = () => {
    updateMutation.mutate(
      { id, data: { hook, script, caption } },
      {
        onSuccess: (data) => {
          toast({ title: "Changes saved successfully" });
          queryClient.setQueryData(getGetGenerationQueryKey(id), (old: any) => 
            old ? { ...old, hook: data.hook, script: data.script, caption: data.caption } : old
          );
        },
        onError: () => {
          toast({ variant: "destructive", title: "Failed to save changes" });
        }
      }
    );
  };

  const copyToClipboard = () => {
    const textToCopy = `HOOK:\n${hook}\n\nSCRIPT:\n${script}\n\nCAPTION:\n${caption}\n\n${item?.hashtags ? JSON.parse(item.hashtags).join(' ') : ''}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    toast({ title: "Copied to clipboard!" });
    setTimeout(() => setCopied(false), 2000);
  };

  const exportTxt = () => {
    const textToCopy = `IDEA: ${item?.idea}\nPLATFORM: ${item?.platform}\nSTYLE: ${item?.style}\nVIRAL SCORE: ${item?.viralScore}/100\n\nHOOK:\n${hook}\n\nSCRIPT:\n${script}\n\nSCENES:\n${item?.scenes ? JSON.parse(item.scenes).map((s: Scene) => `Scene ${s.sceneNumber}: ${s.visualDescription} (${s.cameraStyle})`).join('\n') : ''}\n\nCAPTION:\n${caption}\n\n${item?.hashtags ? JSON.parse(item.hashtags).join(' ') : ''}`;
    const blob = new Blob([textToCopy], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `viral-content-${id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const printDocument = () => {
    window.print();
  };

  if (error || (!item && !isLoading)) {
    return (
      <Shell>
        <div className="p-8">
          <div className="bg-destructive/10 text-destructive p-4 rounded-md">
            Failed to load generation record.
          </div>
          <Button className="mt-4" onClick={() => setLocation("/history")}>Back to History</Button>
        </div>
      </Shell>
    );
  }

  const parsedScenes: Scene[] = item?.scenes ? JSON.parse(item.scenes) : [];
  const parsedHashtags: string[] = item?.hashtags ? JSON.parse(item.hashtags) : [];

  return (
    <Shell>
      <div className="flex-1 overflow-y-auto bg-muted/10 print:bg-white print:p-0">
        <div className="container max-w-6xl mx-auto p-4 md:p-8 space-y-6">
          
          {/* Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
            <div className="flex items-center gap-4">
              <Link href="/history">
                <Button variant="ghost" size="icon" className="h-9 w-9">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              </Link>
              <h1 className="text-2xl font-bold tracking-tight">Studio Editor</h1>
            </div>
            
            <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
              <Button variant="outline" size="sm" onClick={copyToClipboard} className="shrink-0">
                {copied ? <Check className="mr-2 h-4 w-4 text-green-500" /> : <Copy className="mr-2 h-4 w-4" />}
                Copy All
              </Button>
              <Button variant="outline" size="sm" onClick={exportTxt} className="shrink-0">
                <FileText className="mr-2 h-4 w-4" />
                TXT
              </Button>
              <Button variant="outline" size="sm" onClick={printDocument} className="shrink-0">
                <Download className="mr-2 h-4 w-4" />
                PDF
              </Button>
              <Button size="sm" onClick={handleSave} disabled={updateMutation.isPending} className="shrink-0 min-w-[100px]">
                {updateMutation.isPending ? "Saving..." : <><Save className="mr-2 h-4 w-4" /> Save</>}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left Column: Metadata & Scenes */}
            <div className="lg:col-span-1 space-y-6">
              <Card className="shadow-sm border-border/50 print:shadow-none print:border-none">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Concept</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {isLoading ? (
                    <div className="space-y-2"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-3/4" /></div>
                  ) : (
                    <>
                      <p className="text-sm">{item?.idea}</p>
                      <div className="flex flex-wrap gap-2 pt-2">
                        <Badge variant="secondary" className="capitalize">{item?.platform}</Badge>
                        <Badge variant="secondary" className="capitalize">{item?.style}</Badge>
                        <Badge variant="outline" className="border-primary/50 text-primary">Score: {item?.viralScore}</Badge>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card className="shadow-sm border-border/50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Video className="h-5 w-5 text-primary" />
                    Shot List
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                  {isLoading ? (
                    Array(3).fill(0).map((_, i) => (
                      <div key={i} className="border p-3 rounded-lg space-y-2">
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="h-10 w-full" />
                      </div>
                    ))
                  ) : (
                    parsedScenes.map((scene) => (
                      <div key={scene.sceneNumber} className="border border-border/50 bg-card p-3 rounded-lg space-y-2 text-sm relative overflow-hidden group">
                        <div className="absolute top-0 left-0 w-1 h-full bg-primary/40 group-hover:bg-primary transition-colors"></div>
                        <div className="flex justify-between items-center pl-2">
                          <span className="font-semibold text-primary">Scene {scene.sceneNumber}</span>
                          <Badge variant="outline" className="text-[10px] h-5">{scene.cameraStyle}</Badge>
                        </div>
                        <p className="text-muted-foreground pl-2">{scene.visualDescription}</p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right Column: Editor */}
            <div className="lg:col-span-2 space-y-6">
              <Tabs defaultValue="script" className="w-full">
                <TabsList className="grid w-full grid-cols-2 lg:w-[400px]">
                  <TabsTrigger value="script">Script & Hook</TabsTrigger>
                  <TabsTrigger value="caption">Caption & Tags</TabsTrigger>
                </TabsList>
                
                <TabsContent value="script" className="space-y-6 mt-4">
                  <Card className="border-primary/30 shadow-[0_0_15px_rgba(0,255,157,0.05)]">
                    <CardHeader className="pb-3 bg-primary/5 border-b border-border/50">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Zap className="h-5 w-5 text-primary" />
                        The Hook (0-3s)
                      </CardTitle>
                      <CardDescription>The most critical part of your video. Keep it punchy.</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-4">
                      {isLoading ? (
                        <Skeleton className="h-20 w-full" />
                      ) : (
                        <Textarea 
                          value={hook} 
                          onChange={(e) => setHook(e.target.value)} 
                          className="min-h-[80px] text-base md:text-lg font-medium resize-none border-primary/20 focus-visible:ring-primary/30"
                        />
                      )}
                    </CardContent>
                  </Card>

                  <Card className="border-border/50">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <MessageSquare className="h-5 w-5 text-blue-500" />
                        Full Script
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {isLoading ? (
                        <Skeleton className="h-[300px] w-full" />
                      ) : (
                        <Textarea 
                          value={script} 
                          onChange={(e) => setScript(e.target.value)} 
                          className="min-h-[350px] font-mono text-sm resize-y leading-relaxed"
                        />
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>
                
                <TabsContent value="caption" className="space-y-6 mt-4">
                  <Card className="border-border/50">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg">Post Caption</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {isLoading ? (
                        <Skeleton className="h-32 w-full" />
                      ) : (
                        <Textarea 
                          value={caption} 
                          onChange={(e) => setCaption(e.target.value)} 
                          className="min-h-[150px] resize-none"
                        />
                      )}
                    </CardContent>
                  </Card>

                  <Card className="border-border/50 bg-muted/30">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Hash className="h-5 w-5 text-muted-foreground" />
                        Optimized Hashtags
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {isLoading ? (
                        <div className="flex gap-2"><Skeleton className="h-6 w-16" /><Skeleton className="h-6 w-20" /></div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {parsedHashtags.map((tag, i) => (
                            <Badge key={i} variant="secondary" className="hover:bg-primary/20 cursor-default transition-colors">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}