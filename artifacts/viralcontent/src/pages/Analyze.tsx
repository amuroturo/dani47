import { useState } from "react";
import { Shell } from "@/components/layout/Shell";
import { useAnalyzeContent } from "@workspace/api-client-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, LineChart, Sparkles, TrendingUp, Scissors, MessageCircle, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";

const formSchema = z.object({
  description: z.string().min(10, "Description must be at least 10 characters"),
  platform: z.enum(["tiktok", "instagram", "youtube"]).optional(),
  currentHook: z.string().optional(),
  currentCaption: z.string().optional(),
});

export default function Analyze() {
  const { toast } = useToast();
  const analyzeMutation = useAnalyzeContent();
  const [result, setResult] = useState<any>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      description: "",
      platform: "tiktok",
      currentHook: "",
      currentCaption: "",
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    analyzeMutation.mutate({ data: values }, {
      onSuccess: (data) => {
        setResult(data);
        toast({ title: "Analysis complete!" });
      },
      onError: (error) => {
        toast({
          variant: "destructive",
          title: "Analysis failed",
          description: (error as any).error || "Failed to analyze content.",
        });
      }
    });
  };

  return (
    <Shell>
      <div className="flex-1 overflow-y-auto bg-muted/10 p-6 md:p-8">
        <div className="container max-w-5xl mx-auto space-y-8">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">Content Analyzer</h1>
            <p className="text-muted-foreground">
              Paste your existing ideas or drafts and get AI-powered improvements for virality.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card className="border-border/50 shadow-sm h-fit">
              <CardHeader>
                <CardTitle>Input Content</CardTitle>
                <CardDescription>Provide what you have so far.</CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Video Concept / Description *</FormLabel>
                          <FormControl>
                            <Textarea placeholder="What is the video about? Describe the visuals and core message..." className="min-h-[100px] resize-none" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="platform"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Target Platform</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select platform" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="tiktok">TikTok</SelectItem>
                              <SelectItem value="instagram">Instagram Reels</SelectItem>
                              <SelectItem value="youtube">YouTube Shorts</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="currentHook"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Current Hook (Optional)</FormLabel>
                          <FormControl>
                            <Textarea placeholder="How does the video start?" className="resize-none" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="currentCaption"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Current Caption (Optional)</FormLabel>
                          <FormControl>
                            <Textarea placeholder="Your planned caption..." className="resize-none" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button type="submit" className="w-full" disabled={analyzeMutation.isPending}>
                      {analyzeMutation.isPending ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing...</>
                      ) : (
                        <><LineChart className="mr-2 h-4 w-4" /> Analyze Potential</>
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>

            <div className="space-y-6">
              {analyzeMutation.isPending ? (
                <div className="h-full min-h-[400px] border rounded-xl bg-card flex flex-col items-center justify-center p-8 text-center space-y-4">
                  <div className="relative">
                    <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full animate-pulse" />
                    <Sparkles className="h-12 w-12 text-primary animate-bounce relative z-10" />
                  </div>
                  <h3 className="text-xl font-bold">Analyzing Content Vectors...</h3>
                  <p className="text-muted-foreground text-sm max-w-xs">Comparing your concept against current algorithmic trends and proven viral frameworks.</p>
                </div>
              ) : result ? (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <Card className="border-primary/40 shadow-[0_0_20px_rgba(0,255,157,0.05)] bg-gradient-to-br from-card to-primary/5">
                    <CardContent className="pt-6">
                      <div className="flex flex-col items-center text-center space-y-4">
                        <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Viral Potential Score</p>
                        <div className="text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-br from-primary to-blue-500">
                          {result.overallScore}
                        </div>
                        <Progress value={result.overallScore} className="h-2 w-full max-w-[250px]" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-3 border-b bg-muted/20">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Zap className="h-4 w-4 text-amber-500" /> Better Hook
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 text-sm font-medium italic">
                      "{result.betterHook}"
                    </CardContent>
                  </Card>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <Scissors className="h-4 w-4 text-blue-500" /> Editing Ideas
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                          {result.editingIdeas?.map((idea: string, i: number) => (
                            <li key={i} className="flex gap-2 items-start">
                              <span className="text-primary mt-0.5">•</span>
                              {idea}
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <TrendingUp className="h-4 w-4 text-green-500" /> Trend Integration
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                          {result.trendingImprovements?.map((imp: string, i: number) => (
                            <li key={i} className="flex gap-2 items-start">
                              <span className="text-primary mt-0.5">•</span>
                              {imp}
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  </div>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <MessageCircle className="h-4 w-4 text-purple-500" /> Improved Caption
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm whitespace-pre-wrap text-muted-foreground">
                      {result.betterCaption}
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <div className="h-full min-h-[400px] border rounded-xl bg-card border-dashed flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
                  <LineChart className="h-12 w-12 mb-4 opacity-20" />
                  <p>Submit your content on the left to see its viral potential and get AI-driven improvements.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
