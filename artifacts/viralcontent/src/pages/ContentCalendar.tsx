import { useState, useEffect, useCallback } from "react";
import { Shell } from "@/components/layout/Shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, Sparkles, Loader2, GripVertical, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format, addDays, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths } from "date-fns";

interface CalendarEntry {
  id: number;
  title: string;
  platform: string;
  scheduledDate: string;
  topic: string | null;
  hook: string | null;
  caption: string | null;
  cta: string | null;
  hashtags: string;
  status: string;
}

const PLATFORM_COLORS: Record<string, string> = {
  tiktok: "bg-pink-500/20 text-pink-300 border-pink-500/30",
  instagram: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  youtube: "bg-red-500/20 text-red-300 border-red-500/30",
  linkedin: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  facebook: "bg-blue-600/20 text-blue-300 border-blue-600/30",
};

export default function ContentCalendar() {
  const [entries, setEntries] = useState<CalendarEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedEntry, setSelectedEntry] = useState<CalendarEntry | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [draggedEntry, setDraggedEntry] = useState<CalendarEntry | null>(null);
  const { toast } = useToast();

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    const start = startOfMonth(currentMonth).toISOString();
    const end = endOfMonth(addMonths(currentMonth, 2)).toISOString();
    try {
      const res = await fetch(`/api/calendar?start=${start}&end=${end}`);
      if (res.ok) setEntries(await res.json());
    } catch { /* empty */ }
    setLoading(false);
  }, [currentMonth]);

  useEffect(() => { fetchEntries(); }, [fetchEntries]);

  const days = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });

  const handleGenerateCalendar = async (formData: FormData) => {
    setGenerating(true);
    try {
      const res = await fetch("/api/calendar/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          days: parseInt(String(formData.get("days")), 10),
          platform: formData.get("platform"),
          niche: formData.get("niche") || undefined,
        }),
      });
      if (res.ok) {
        toast({ title: "Calendar generated!" });
        setGenerateOpen(false);
        fetchEntries();
      } else {
        const data = await res.json();
        toast({ title: "Error", description: data.error, variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Generation failed", variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  };

  const handleDrop = async (entry: CalendarEntry, newDate: Date) => {
    try {
      await fetch(`/api/calendar/${entry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduledDate: newDate.toISOString() }),
      });
      fetchEntries();
    } catch {
      toast({ title: "Error", description: "Failed to move entry", variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    await fetch(`/api/calendar/${id}`, { method: "DELETE" });
    setSelectedEntry(null);
    fetchEntries();
  };

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const firstDayOffset = startOfMonth(currentMonth).getDay();

  return (
    <Shell>
      <div className="flex-1 p-8 pt-6 space-y-6 overflow-y-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Content Calendar</h2>
            <p className="text-muted-foreground">Plan and schedule your content</p>
          </div>
          <div className="flex gap-2">
            <Dialog open={generateOpen} onOpenChange={setGenerateOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <Sparkles className="h-4 w-4" />
                  AI Generate
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Generate Content Calendar</DialogTitle>
                  <DialogDescription>AI will create a content plan for you</DialogDescription>
                </DialogHeader>
                <form onSubmit={(e) => { e.preventDefault(); handleGenerateCalendar(new FormData(e.currentTarget)); }} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Duration</Label>
                    <Select name="days" defaultValue="30">
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="30">30 Days</SelectItem>
                        <SelectItem value="60">60 Days</SelectItem>
                        <SelectItem value="90">90 Days</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Platform</Label>
                    <Select name="platform" defaultValue="tiktok">
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="tiktok">TikTok</SelectItem>
                        <SelectItem value="instagram">Instagram</SelectItem>
                        <SelectItem value="youtube">YouTube</SelectItem>
                        <SelectItem value="linkedin">LinkedIn</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Niche (optional)</Label>
                    <Input name="niche" placeholder="e.g., fitness, tech, cooking" />
                  </div>
                  <DialogFooter>
                    <Button type="submit" disabled={generating}>
                      {generating ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Generating...</> : "Generate"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
            <Button className="gap-2" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Entry
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h3 className="text-lg font-semibold">{format(currentMonth, "MMMM yyyy")}</h3>
          <Button variant="ghost" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {loading ? (
          <Skeleton className="h-[600px] w-full rounded-xl" />
        ) : (
          <div className="border rounded-xl overflow-hidden">
            <div className="grid grid-cols-7 bg-muted">
              {weekDays.map((d) => (
                <div key={d} className="p-2 text-center text-sm font-medium text-muted-foreground border-b">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {[...Array(firstDayOffset)].map((_, i) => (
                <div key={`empty-${i}`} className="min-h-[100px] border-b border-r bg-muted/30" />
              ))}
              {days.map((day) => {
                const dayEntries = entries.filter((e) => isSameDay(new Date(e.scheduledDate), day));
                return (
                  <div
                    key={day.toISOString()}
                    className="min-h-[100px] border-b border-r p-1 hover:bg-muted/20 transition-colors"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedEntry) {
                        handleDrop(draggedEntry, day);
                        setDraggedEntry(null);
                      }
                    }}
                  >
                    <div className="text-xs font-medium text-muted-foreground p-1">
                      {format(day, "d")}
                    </div>
                    <div className="space-y-1">
                      {dayEntries.map((entry) => (
                        <div
                          key={entry.id}
                          draggable
                          onDragStart={() => setDraggedEntry(entry)}
                          onClick={() => setSelectedEntry(entry)}
                          className={`text-xs p-1 rounded cursor-pointer truncate border ${PLATFORM_COLORS[entry.platform] ?? "bg-muted"}`}
                        >
                          {entry.title}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Entry detail dialog */}
        <Dialog open={!!selectedEntry} onOpenChange={() => setSelectedEntry(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{selectedEntry?.title}</DialogTitle>
              <DialogDescription>
                <Badge variant="secondary" className="mr-2">{selectedEntry?.platform}</Badge>
                {selectedEntry?.scheduledDate && format(new Date(selectedEntry.scheduledDate), "PPP")}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              {selectedEntry?.hook && (
                <div><p className="text-xs font-medium text-muted-foreground">Hook</p><p className="text-sm">{selectedEntry.hook}</p></div>
              )}
              {selectedEntry?.caption && (
                <div><p className="text-xs font-medium text-muted-foreground">Caption</p><p className="text-sm">{selectedEntry.caption}</p></div>
              )}
              {selectedEntry?.cta && (
                <div><p className="text-xs font-medium text-muted-foreground">CTA</p><p className="text-sm">{selectedEntry.cta}</p></div>
              )}
            </div>
            <DialogFooter>
              <Button variant="destructive" size="sm" onClick={() => selectedEntry && handleDelete(selectedEntry.id)}>
                <Trash2 className="h-4 w-4 mr-1" />Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create entry dialog */}
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Calendar Entry</DialogTitle>
            </DialogHeader>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const res = await fetch("/api/calendar", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    title: fd.get("title"),
                    platform: fd.get("platform"),
                    scheduledDate: fd.get("scheduledDate"),
                    hook: fd.get("hook") || undefined,
                    caption: fd.get("caption") || undefined,
                    cta: fd.get("cta") || undefined,
                  }),
                });
                if (res.ok) {
                  setCreateOpen(false);
                  fetchEntries();
                  toast({ title: "Entry created!" });
                }
              }}
              className="space-y-4"
            >
              <div className="space-y-2">
                <Label>Title</Label>
                <Input name="title" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Platform</Label>
                  <Select name="platform" defaultValue="tiktok">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tiktok">TikTok</SelectItem>
                      <SelectItem value="instagram">Instagram</SelectItem>
                      <SelectItem value="youtube">YouTube</SelectItem>
                      <SelectItem value="linkedin">LinkedIn</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Input name="scheduledDate" type="date" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Hook</Label>
                <Input name="hook" />
              </div>
              <div className="space-y-2">
                <Label>Caption</Label>
                <Textarea name="caption" />
              </div>
              <DialogFooter>
                <Button type="submit">Create</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </Shell>
  );
}
