import { useState, useRef } from "react";
import { Shell } from "@/components/layout/Shell";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useGenerateContent } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Wand2, Loader2, PlaySquare, AlignLeft, Sparkles, Target } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  idea: z.string().min(5, "Idea must be at least 5 characters"),
  platform: z.enum(["tiktok", "instagram", "youtube"]),
  style: z.enum(["viral", "educational", "storytelling", "motivational", "promotional"]),
  targetAudience: z.string().optional(),
});

export default function Generate() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const generateMutation = useGenerateContent();
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      idea: "",
      platform: "tiktok",
      style: "viral",
      targetAudience: "",
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    generateMutation.mutate({ data: values }, {
      onSuccess: (data) => {
        toast({
          title: "Content generated!",
          description: "Your viral content has been created.",
        });
        queryClient.invalidateQueries({ queryKey: ["/api/history"] });
        queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
        setLocation(`/history/${data.id}`);
      },
      onError: (error) => {
        toast({
          variant: "destructive",
          title: "Generation failed",
          description: (error as any).error || "Failed to generate content. Please try again.",
        });
      }
    });
  };

  return (
    <Shell>
      <div className="flex-1 overflow-y-auto bg-muted/10">
        <div className="container max-w-4xl mx-auto p-6 md:p-8 space-y-8">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">Studio</h1>
            <p className="text-muted-foreground text-lg">
              Transform a simple idea into a complete, viral-ready production script.
            </p>
          </div>

          <Card className="border-border/50 shadow-md">
            <CardHeader>
              <CardTitle>Content Generator</CardTitle>
              <CardDescription>Fill in the details below to generate your script.</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="idea"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-base">Video Idea</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="e.g. A day in the life of a software engineer working remotely..." 
                            className="min-h-[120px] text-base resize-none bg-background" 
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription>Describe what your video is about. Be as detailed as you like.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="platform"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Platform</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="bg-background">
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
                      name="style"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Content Style</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="bg-background">
                                <SelectValue placeholder="Select style" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="viral">Viral / High-Energy</SelectItem>
                              <SelectItem value="educational">Educational / How-To</SelectItem>
                              <SelectItem value="storytelling">Storytelling / Narrative</SelectItem>
                              <SelectItem value="motivational">Motivational / Inspiring</SelectItem>
                              <SelectItem value="promotional">Promotional / Sales</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="targetAudience"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Target Audience (Optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Gen Z tech enthusiasts, beginner founders..." className="bg-background" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button 
                    type="submit" 
                    className="w-full h-12 text-lg shadow-[0_0_20px_rgba(0,255,157,0.15)] hover:shadow-[0_0_25px_rgba(0,255,157,0.25)] transition-all" 
                    disabled={generateMutation.isPending}
                  >
                    {generateMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Generating your viral hit...
                      </>
                    ) : (
                      <>
                        <Wand2 className="mr-2 h-5 w-5" />
                        Generate Content
                      </>
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      </div>
    </Shell>
  );
}