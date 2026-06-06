import { useState, useEffect } from "react";
import { Shell } from "@/components/layout/Shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Plus, Mail, Shield, UserPlus, Building2, Crown, UserCog } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const ROLE_ICONS: Record<string, typeof Crown> = {
  owner: Crown,
  admin: Shield,
  editor: UserCog,
  viewer: Users,
};

const ROLE_COLORS: Record<string, string> = {
  owner: "bg-yellow-500/20 text-yellow-300",
  admin: "bg-blue-500/20 text-blue-300",
  editor: "bg-green-500/20 text-green-300",
  viewer: "bg-gray-500/20 text-gray-300",
};

interface Workspace {
  workspace: { id: number; name: string; slug: string; maxMembers: number };
  role: string;
}

interface Member {
  member: { id: number; role: string };
  user: { id: number; name: string | null; email: string; avatarUrl: string | null };
}

export default function WorkspacePage() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedWorkspace, setSelectedWorkspace] = useState<Workspace | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetch("/api/workspaces")
      .then((r) => r.json())
      .then((data) => { setWorkspaces(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const fetchMembers = async (id: number) => {
    const res = await fetch(`/api/workspaces/${id}/members`);
    if (res.ok) setMembers(await res.json());
  };

  const selectWorkspace = (ws: Workspace) => {
    setSelectedWorkspace(ws);
    fetchMembers(ws.workspace.id);
  };

  const handleCreate = async (name: string) => {
    const res = await fetch("/api/workspaces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      toast({ title: "Workspace created!" });
      setCreateOpen(false);
      const updated = await fetch("/api/workspaces").then((r) => r.json());
      setWorkspaces(updated);
    }
  };

  const handleInvite = async (email: string, role: string) => {
    if (!selectedWorkspace) return;
    const res = await fetch(`/api/workspaces/${selectedWorkspace.workspace.id}/invite`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, role }),
    });
    if (res.ok) {
      toast({ title: "Invite sent!", description: `Invitation sent to ${email}` });
      setInviteOpen(false);
    } else {
      const data = await res.json();
      toast({ title: "Error", description: data.error, variant: "destructive" });
    }
  };

  return (
    <Shell>
      <div className="flex-1 p-8 pt-6 space-y-6 overflow-y-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Team Workspace</h2>
            <p className="text-muted-foreground">Manage your teams and collaborate</p>
          </div>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2"><Plus className="h-4 w-4" />New Workspace</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Workspace</DialogTitle>
                <DialogDescription>Create a new team workspace</DialogDescription>
              </DialogHeader>
              <form onSubmit={(e) => { e.preventDefault(); handleCreate(new FormData(e.currentTarget).get("name") as string); }} className="space-y-4">
                <div className="space-y-2">
                  <Label>Workspace Name</Label>
                  <Input name="name" placeholder="My Team" required />
                </div>
                <DialogFooter><Button type="submit">Create</Button></DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Your Workspaces</h3>
            {loading ? (
              [...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 w-full" />)
            ) : workspaces.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center">
                  <Building2 className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">No workspaces yet</p>
                </CardContent>
              </Card>
            ) : (
              workspaces.map((ws) => (
                <Card
                  key={ws.workspace.id}
                  className={`cursor-pointer transition-colors hover:bg-muted/50 ${selectedWorkspace?.workspace.id === ws.workspace.id ? "border-primary" : ""}`}
                  onClick={() => selectWorkspace(ws)}
                >
                  <CardContent className="flex items-center justify-between py-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{ws.workspace.name}</p>
                        <p className="text-xs text-muted-foreground">{ws.workspace.slug}</p>
                      </div>
                    </div>
                    <Badge className={ROLE_COLORS[ws.role] ?? ""}>
                      {ws.role}
                    </Badge>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          <div className="lg:col-span-2 space-y-4">
            {selectedWorkspace ? (
              <>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">
                    {selectedWorkspace.workspace.name} — Members
                  </h3>
                  {(selectedWorkspace.role === "owner" || selectedWorkspace.role === "admin") && (
                    <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
                      <DialogTrigger asChild>
                        <Button size="sm" className="gap-2"><UserPlus className="h-4 w-4" />Invite</Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Invite Member</DialogTitle>
                          <DialogDescription>Invite a team member by email</DialogDescription>
                        </DialogHeader>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const fd = new FormData(e.currentTarget);
                            handleInvite(fd.get("email") as string, fd.get("role") as string);
                          }}
                          className="space-y-4"
                        >
                          <div className="space-y-2">
                            <Label>Email</Label>
                            <Input name="email" type="email" placeholder="team@example.com" required />
                          </div>
                          <div className="space-y-2">
                            <Label>Role</Label>
                            <Select name="role" defaultValue="editor">
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="admin">Admin</SelectItem>
                                <SelectItem value="editor">Editor</SelectItem>
                                <SelectItem value="viewer">Viewer</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <DialogFooter><Button type="submit">Send Invite</Button></DialogFooter>
                        </form>
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
                <div className="space-y-2">
                  {members.map((m) => {
                    const RoleIcon = ROLE_ICONS[m.member.role] ?? Users;
                    return (
                      <Card key={m.member.id}>
                        <CardContent className="flex items-center justify-between py-3">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9">
                              <AvatarImage src={m.user.avatarUrl ?? undefined} />
                              <AvatarFallback>{(m.user.name ?? m.user.email).charAt(0).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-sm font-medium">{m.user.name ?? m.user.email}</p>
                              <p className="text-xs text-muted-foreground">{m.user.email}</p>
                            </div>
                          </div>
                          <Badge className={ROLE_COLORS[m.member.role] ?? ""}>
                            <RoleIcon className="h-3 w-3 mr-1" />{m.member.role}
                          </Badge>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                <p>Select a workspace to view members</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Shell>
  );
}
