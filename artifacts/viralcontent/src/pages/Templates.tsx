import { useState, useEffect } from "react";
import { Shell } from "@/components/layout/Shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Plus, Copy, Hash, Sparkles, Video, Instagram, Youtube, Linkedin, Facebook, Podcast } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

const PLATFORM_ICONS: Record<string, typeof Video> = {
  tiktok: Video,
  instagram: Instagram,
  youtube: Youtube,
  linkedin: Linkedin,
  facebook: Facebook,
  podcast: Podcast,
};

const PLATFORMS = ["tiktok", "instagram", "youtube", "linkedin", "facebook", "podcast"];

interface Template {
  id: number;
  categoryId: number;
  name: string;
  description: string | null;
  platform: string;
  hook: string;
  structure: string;
  cta: string;
  hashtags: string;
  usageCount: number;
}

export default function Templates() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchTemplates();
  }, [platform]);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (platform !== "all") params.set("platform", platform);
      const res = await fetch(`/api/templates?${params}`);
      if (res.ok) {
        const data = await res.json();
        setTemplates(data);
      }
    } catch {
      toast({ title: "Error", description: "Failed to load templates", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleUseTemplate = async (template: Template) => {
    await fetch(`/api/templates/${template.id}/use`, { method: "POST" });
    toast({ title: "Template applied!", description: `Using "${template.name}" template.` });
  };

  const filtered = templates.filter(
    (t) => !search || t.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Shell>
      <div className="flex-1 p-8 pt-6 space-y-6 overflow-y-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Template Marketplace</h2>
            <p className="text-muted-foreground">Browse and use proven content templates</p>
          </div>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Create Template
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Create Template</DialogTitle>
                <DialogDescription>Create a reusable content template</DialogDescription>
              </DialogHeader>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  const res = await fetch("/api/templates", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      categoryId: 1,
                      name: formData.get("name"),
                      description: formData.get("description"),
                      platform: formData.get("platform"),
                      hook: formData.get("hook"),
                      structure: formData.get("structure"),
                      cta: formData.get("cta"),
                      hashtags: String(formData.get("hashtags") || "").split(",").map((h) => h.trim()).filter(Boolean),
                    }),
                  });
                  if (res.ok) {
                    toast({ title: "Template created!" });
                    setCreateOpen(false);
                    fetchTemplates();
                  }
                }}
                className="space-y-4"
              >
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" name="name" placeholder="Template name" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="platform">Platform</Label>
                  <Select name="platform" defaultValue="tiktok">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {PLATFORMS.map((p) => (
                        <SelectItem key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hook">Hook</Label>
                  <Textarea id="hook" name="hook" placeholder="Attention-grabbing opening" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="structure">Structure</Label>
                  <Textarea id="structure" name="structure" placeholder="Content structure/outline" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cta">Call to Action</Label>
                  <Input id="cta" name="cta" placeholder="What should the viewer do?" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hashtags">Hashtags (comma-separated)</Label>
                  <Input id="hashtags" name="hashtags" placeholder="viral, trending, fyp" />
                </div>
                <DialogFooter>
                  <Button type="submit">Create</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search templates..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Tabs value={platform} onValueChange={setPlatform}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              {PLATFORMS.map((p) => (
                <TabsTrigger key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-48" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-20 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Sparkles className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold">No templates found</h3>
            <p className="text-muted-foreground">Try a different search or create your own template</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((template) => {
              const Icon = PLATFORM_ICONS[template.platform] ?? Video;
              let hashtags: string[] = [];
              try { hashtags = JSON.parse(template.hashtags); } catch { /* empty */ }
              return (
                <Card key={template.id} className="flex flex-col">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-primary" />
                        <CardTitle className="text-base">{template.name}</CardTitle>
                      </div>
                      <Badge variant="secondary">{template.platform}</Badge>
                    </div>
                    {template.description && <CardDescription>{template.description}</CardDescription>}
                  </CardHeader>
                  <CardContent className="flex-1 space-y-3">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">Hook</p>
                      <p className="text-sm">{template.hook}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">CTA</p>
                      <p className="text-sm">{template.cta}</p>
                    </div>
                    {hashtags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {hashtags.slice(0, 5).map((tag) => (
                          <Badge key={tag} variant="outline" className="text-xs">
                            <Hash className="h-3 w-3 mr-0.5" />{tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </CardContent>
                  <CardFooter className="flex justify-between">
                    <span className="text-xs text-muted-foreground">{template.usageCount} uses</span>
                    <Button size="sm" onClick={() => handleUseTemplate(template)}>
                      <Copy className="h-3 w-3 mr-1" />
                      Use Template
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </Shell>
  );
}
