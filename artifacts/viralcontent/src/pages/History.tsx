import { useState } from "react";
import { Shell } from "@/components/layout/Shell";
import { useListHistory, getListHistoryQueryKey, useDeleteGeneration, useDuplicateGeneration } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Trash2, Copy, FileEdit, Calendar, AlertCircle, Loader2, Sparkles, Filter } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function History() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [platform, setPlatform] = useState<string>("all");
  const [style, setStyle] = useState<string>("all");

  const queryParams = {
    ...(platform !== "all" && { platform }),
    ...(style !== "all" && { style })
  };

  const { data: history, isLoading, error } = useListHistory(queryParams, {
    query: { queryKey: getListHistoryQueryKey(queryParams) }
  });

  const deleteMutation = useDeleteGeneration({
    mutation: {
      onSuccess: () => {
        toast({ title: "Deleted successfully" });
        queryClient.invalidateQueries({ queryKey: ["/api/history"] });
        queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      }
    }
  });

  const duplicateMutation = useDuplicateGeneration({
    mutation: {
      onSuccess: (data) => {
        toast({ title: "Duplicated successfully" });
        queryClient.invalidateQueries({ queryKey: ["/api/history"] });
        queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
        setLocation(`/history/${data.id}`);
      }
    }
  });

  const handleDelete = (id: number) => {
    deleteMutation.mutate({ id });
  };

  const handleDuplicate = (id: number) => {
    duplicateMutation.mutate({ id });
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-green-500 bg-green-500/10 border-green-500/20";
    if (score >= 70) return "text-yellow-500 bg-yellow-500/10 border-yellow-500/20";
    return "text-orange-500 bg-orange-500/10 border-orange-500/20";
  };

  return (
    <Shell>
      <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">History</h1>
            <p className="text-muted-foreground">
              Your library of generated content ideas and scripts.
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-muted/50 p-1 rounded-md">
              <Filter className="h-4 w-4 text-muted-foreground ml-2" />
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger className="w-[130px] h-8 text-xs bg-transparent border-0 focus:ring-0">
                  <SelectValue placeholder="Platform" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Platforms</SelectItem>
                  <SelectItem value="tiktok">TikTok</SelectItem>
                  <SelectItem value="instagram">Instagram</SelectItem>
                  <SelectItem value="youtube">YouTube</SelectItem>
                </SelectContent>
              </Select>
              
              <div className="w-px h-4 bg-border mx-1"></div>
              
              <Select value={style} onValueChange={setStyle}>
                <SelectTrigger className="w-[130px] h-8 text-xs bg-transparent border-0 focus:ring-0">
                  <SelectValue placeholder="Style" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Styles</SelectItem>
                  <SelectItem value="viral">Viral</SelectItem>
                  <SelectItem value="educational">Educational</SelectItem>
                  <SelectItem value="storytelling">Storytelling</SelectItem>
                  <SelectItem value="motivational">Motivational</SelectItem>
                  <SelectItem value="promotional">Promotional</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>Failed to load history.</AlertDescription>
          </Alert>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader className="space-y-4">
                  <div className="flex justify-between">
                    <div className="h-5 w-16 bg-muted rounded-full" />
                    <div className="h-5 w-16 bg-muted rounded-full" />
                  </div>
                  <div className="h-4 w-3/4 bg-muted rounded" />
                </CardHeader>
                <CardContent>
                  <div className="h-20 w-full bg-muted rounded" />
                </CardContent>
                <CardFooter>
                  <div className="h-9 w-full bg-muted rounded" />
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : history?.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center border rounded-xl bg-card border-dashed">
            <div className="bg-muted p-4 rounded-full mb-4">
              <Sparkles className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="font-semibold text-lg">No content found</h3>
            <p className="text-muted-foreground text-sm max-w-sm mb-6 mt-1">
              {platform !== "all" || style !== "all" 
                ? "Try adjusting your filters to find what you're looking for." 
                : "You haven't generated any content yet."}
            </p>
            <Link href="/generate">
              <Button>Generate Content</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {history?.map((item) => (
              <Card key={item.id} className="flex flex-col overflow-hidden transition-all hover:shadow-md border-border/60 hover:border-primary/30 group">
                <CardHeader className="pb-4">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex gap-2 flex-wrap">
                      <Badge variant="outline" className="capitalize bg-muted/50">{item.platform}</Badge>
                      <Badge variant="outline" className="capitalize bg-muted/50">{item.style}</Badge>
                    </div>
                    <Badge variant="outline" className={`font-mono font-bold ${getScoreColor(item.viralScore)}`}>
                      {item.viralScore} / 100
                    </Badge>
                  </div>
                  <CardTitle className="text-lg line-clamp-2 leading-tight" title={item.idea}>
                    {item.idea}
                  </CardTitle>
                  <CardDescription className="flex items-center gap-1.5 text-xs">
                    <Calendar className="h-3 w-3" />
                    {format(new Date(item.createdAt), "MMM d, yyyy 'at' h:mm a")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <div className="bg-muted/30 p-3 rounded-md text-sm text-muted-foreground line-clamp-3 italic border border-border/50">
                    "{item.hook}"
                  </div>
                </CardContent>
                <CardFooter className="pt-4 border-t bg-muted/10 gap-2 flex-wrap">
                  <Link href={`/history/${item.id}`} className="flex-1">
                    <Button variant="default" className="w-full gap-1.5 h-9" size="sm">
                      <FileEdit className="h-3.5 w-3.5" />
                      View
                    </Button>
                  </Link>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-9 px-3"
                    onClick={() => handleDuplicate(item.id)}
                    disabled={duplicateMutation.isPending}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline" size="sm" className="h-9 px-3 text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/20">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this generation?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This action cannot be undone. This will permanently delete your script and concept.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction 
                          onClick={() => handleDelete(item.id)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}