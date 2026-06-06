import { Link, useLocation } from "wouter";
import { useClerk, useUser } from "@clerk/react";
import { LayoutDashboard, Wand2, History, LineChart, Settings, LogOut, Menu, CreditCard, Users, FileText, TrendingUp, Target, Calendar, Repeat2 } from "lucide-react";
import { NotificationsCenter } from "@/components/NotificationsCenter";
import { CreditsDisplay } from "@/components/CreditsDisplay";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/generate", label: "Studio", icon: Wand2 },
  { href: "/history", label: "History", icon: History },
  { href: "/analyze", label: "Analyze", icon: LineChart },
];

const toolsNavItems = [
  { href: "/templates", label: "Templates", icon: FileText },
  { href: "/trends", label: "Trend Hunter", icon: TrendingUp },
  { href: "/competitor", label: "Competitor Analysis", icon: Target },
  { href: "/calendar", label: "Content Calendar", icon: Calendar },
  { href: "/repurpose", label: "Repurpose", icon: Repeat2 },
];

const manageNavItems = [
  { href: "/billing", label: "Billing", icon: CreditCard },
  { href: "/workspace", label: "Workspace", icon: Users },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { signOut } = useClerk();
  const { user } = useUser();
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

  const NavLinks = () => (
    <>
      <div className="space-y-1">
        {navItems.map((item) => {
          const isActive = location === item.href || location.startsWith(`${item.href}/`);
          return (
            <Link key={item.href} href={item.href}>
              <span className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
                <item.icon className="h-4 w-4" />
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
      <div className="mt-6 space-y-1">
        <div className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Tools</div>
        {toolsNavItems.map((item) => {
          const isActive = location === item.href || location.startsWith(`${item.href}/`);
          return (
            <Link key={item.href} href={item.href}>
              <span className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
                <item.icon className="h-4 w-4" />
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
      <div className="mt-6 space-y-1">
        <div className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Manage</div>
        {manageNavItems.map((item) => {
          const isActive = location === item.href || location.startsWith(`${item.href}/`);
          return (
            <Link key={item.href} href={item.href}>
              <span className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
                <item.icon className="h-4 w-4" />
                {item.label}
              </span>
            </Link>
          );
        })}
        <Link href="/settings">
          <span className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${location === "/settings" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
            <Settings className="h-4 w-4" />
            Settings
          </span>
        </Link>
      </div>
    </>
  );

  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-background md:flex-row">
      {/* Mobile header */}
      <header className="flex h-14 items-center gap-4 border-b bg-card px-4 md:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="shrink-0 md:hidden">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Toggle navigation menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[280px] flex flex-col p-0">
            <div className="flex h-14 items-center border-b px-6">
              <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
                <Wand2 className="h-5 w-5 text-primary" />
                <span>ViralContent</span>
              </Link>
            </div>
            <ScrollArea className="flex-1 px-4 py-4">
              <NavLinks />
            </ScrollArea>
            <div className="mt-auto border-t p-4 flex items-center justify-between">
              <div className="flex items-center gap-2 overflow-hidden">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user?.imageUrl} />
                  <AvatarFallback>{user?.firstName?.charAt(0) || "U"}</AvatarFallback>
                </Avatar>
                <div className="truncate">
                  <p className="truncate text-sm font-medium leading-none">{user?.fullName}</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={() => signOut({ redirectUrl: basePath || "/" })}>
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </SheetContent>
        </Sheet>
        <div className="w-full flex-1 flex justify-center">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
            <Wand2 className="h-5 w-5 text-primary" />
            <span>ViralContent</span>
          </Link>
        </div>
      </header>

      {/* Desktop sidebar */}
      <aside className="hidden w-[240px] flex-col border-r bg-card md:flex">
        <div className="flex h-16 items-center border-b px-6">
          <Link href="/dashboard" className="flex items-center gap-2 font-bold text-lg cursor-pointer">
            <div className="bg-primary p-1 rounded">
              <Wand2 className="h-5 w-5 text-primary-foreground" />
            </div>
            <span>ViralContent</span>
          </Link>
        </div>
        <ScrollArea className="flex-1 px-4 py-6">
          <NavLinks />
        </ScrollArea>
        <div className="mt-auto border-t p-4 flex items-center justify-between bg-muted/30">
          <div className="flex items-center gap-3 overflow-hidden cursor-pointer" onClick={() => window.location.href = `${basePath}/settings`}>
            <Avatar className="h-9 w-9 border border-border">
              <AvatarImage src={user?.imageUrl} />
              <AvatarFallback>{user?.firstName?.charAt(0) || "U"}</AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-semibold">{user?.fullName}</span>
              <span className="truncate text-xs text-muted-foreground">{user?.primaryEmailAddress?.emailAddress}</span>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="shrink-0 text-muted-foreground hover:text-foreground" onClick={() => signOut({ redirectUrl: basePath || "/" })}>
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="flex items-center justify-end gap-2 px-4 py-2 border-b bg-card md:flex hidden">
          <CreditsDisplay />
          <NotificationsCenter />
        </div>
        {children}
      </main>
    </div>
  );
}