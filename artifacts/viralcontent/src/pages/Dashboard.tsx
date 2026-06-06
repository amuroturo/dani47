import { useQuery } from "@tanstack/react-query";
import { useGetStats, getGetStatsQueryKey } from "@workspace/api-client-react";
import { Shell } from "@/components/layout/Shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Activity, Zap, TrendingUp, Calendar, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: stats, isLoading } = useGetStats({ 
    query: { 
      queryKey: getGetStatsQueryKey() 
    } 
  });

  if (isLoading) {
    return (
      <Shell>
        <div className="flex-1 p-8 pt-6 space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="h-4 w-24 bg-muted rounded"></CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-8 w-16 bg-muted rounded mt-2"></div>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="h-[400px] bg-muted rounded-xl animate-pulse" />
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="flex-1 p-8 pt-6 space-y-8 overflow-y-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Overview</h2>
            <p className="text-muted-foreground">Your content generation performance</p>
          </div>
          <Link href="/generate">
            <Button className="gap-2">
              <Zap className="h-4 w-4" />
              New Generation
            </Button>
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Generations</CardTitle>
              <BarChart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalGenerations || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Viral Score</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.avgViralScore ? Math.round(stats.avgViralScore) : 0}</div>
              <p className="text-xs text-muted-foreground">Out of 100</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Top Viral Score</CardTitle>
              <TrendingUp className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{stats?.topViralScore || 0}</div>
              <p className="text-xs text-muted-foreground">Best performing idea</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Most Used Style</CardTitle>
              <Zap className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold capitalize">
                {stats?.styleBreakdown?.length ? [...stats.styleBreakdown].sort((a,b) => b.count - a.count)[0].style : '-'}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Your latest generated content concepts.</CardDescription>
            </CardHeader>
            <CardContent>
              {stats?.recentGenerations && stats.recentGenerations.length > 0 ? (
                <div className="space-y-6">
                  {stats.recentGenerations.map((gen) => (
                    <div key={gen.id} className="flex items-center justify-between group">
                      <div className="flex items-center gap-4">
                        <div className="bg-primary/10 p-2 rounded-full">
                          <Calendar className="h-4 w-4 text-primary" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-medium leading-none line-clamp-1 max-w-[250px]">{gen.idea}</p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(gen.createdAt), "MMM d, yyyy")} • <span className="capitalize">{gen.platform}</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm font-medium">{gen.viralScore}</p>
                          <p className="text-xs text-muted-foreground">Score</p>
                        </div>
                        <Link href={`/history/${gen.id}`}>
                          <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity">
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="bg-muted p-4 rounded-full mb-4">
                    <Zap className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="font-semibold text-lg">No generations yet</h3>
                  <p className="text-muted-foreground text-sm max-w-sm mb-4">You haven't generated any viral content yet. Start your first generation to see stats.</p>
                  <Link href="/generate">
                    <Button>Create Content</Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
          
          <Card className="col-span-3">
            <CardHeader>
              <CardTitle>Platform Breakdown</CardTitle>
              <CardDescription>Where your content is targeted</CardDescription>
            </CardHeader>
            <CardContent>
              {stats?.platformBreakdown && stats.platformBreakdown.length > 0 ? (
                <div className="space-y-4">
                  {stats.platformBreakdown.map((platform) => (
                    <div key={platform.platform} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="capitalize font-medium">{platform.platform}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="h-2 w-24 bg-muted rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-primary" 
                            style={{ width: `${(platform.count / (stats.totalGenerations || 1)) * 100}%` }}
                          />
                        </div>
                        <span className="text-sm text-muted-foreground tabular-nums">{platform.count}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">No data available</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Shell>
  );
}