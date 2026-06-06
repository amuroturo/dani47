import { Link } from "wouter";
import { Wand2, Play, Zap, ArrowRight, Video, Sparkles, CheckCircle2, LineChart } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Landing() {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground selection:bg-primary/30">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 max-w-screen-2xl items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl">
            <div className="bg-primary p-1.5 rounded text-primary-foreground">
              <Wand2 className="h-5 w-5" />
            </div>
            ViralContent
          </div>
          <nav className="flex items-center gap-4">
            <Link href="/sign-in">
              <Button variant="ghost" className="hidden sm:inline-flex">Sign In</Button>
            </Link>
            <Link href="/sign-up">
              <Button>Get Started</Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-24 pb-32 md:pt-32 md:pb-40">
          {/* Background decoration */}
          <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_top_right,var(--color-primary)_0%,transparent_40%)] opacity-20 dark:opacity-10" />
          <div className="absolute inset-0 z-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay pointer-events-none" />

          <div className="container relative z-10 mx-auto px-4 md:px-6 text-center max-w-4xl">
            <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm font-medium text-primary mb-6">
              <Sparkles className="mr-2 h-4 w-4" />
              AI-Powered Content Engine
            </div>
            
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6 leading-tight text-balance">
              Turn Ideas Into <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-500">Viral Short-Form</span> Video Instantly.
            </h1>
            
            <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto text-balance">
              The professional production suite for internet-speed creators. Generate scripts, scenes, hooks, and captions optimized for TikTok, Reels, and Shorts in seconds.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/sign-up">
                <Button size="lg" className="w-full sm:w-auto text-lg h-14 px-8 group relative overflow-hidden">
                  <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]" />
                  Start Creating Now <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link href="/sign-in">
                <Button size="lg" variant="outline" className="w-full sm:w-auto text-lg h-14 px-8 border-primary/20 hover:bg-primary/5">
                  <Play className="mr-2 h-5 w-5" /> View Demo
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-24 bg-muted/40 border-y border-border">
          <div className="container mx-auto px-4 md:px-6">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Everything you need to go viral</h2>
              <p className="text-lg text-muted-foreground">Stop staring at a blank screen. Our AI analyzes trends to generate content that actually performs.</p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  title: "Hook Generation",
                  description: "Scroll-stopping first 3 seconds designed to lock in viewer attention immediately.",
                  icon: Zap,
                },
                {
                  title: "Scene-by-Scene Breakdown",
                  description: "Detailed visual descriptions and camera angles so you know exactly what to film.",
                  icon: Video,
                },
                {
                  title: "Engagement Optimization",
                  description: "Captions and hashtags tailored to each platform's unique algorithm.",
                  icon: LineChart,
                }
              ].map((feature, i) => (
                <div key={i} className="p-6 bg-card rounded-2xl border border-border/50 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
                  <div className="h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <feature.icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Social Proof / Trust */}
        <section className="py-24">
          <div className="container mx-auto px-4 md:px-6">
            <div className="flex flex-col md:flex-row items-center gap-12">
              <div className="flex-1 space-y-6">
                <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-balance">Built for the modern creator economy.</h2>
                <ul className="space-y-4">
                  {["Optimized for TikTok, Reels, and Shorts", "Educational, Storytelling, and Viral frameworks", "Predictive Viral Scoring engine", "One-click export to clipboard or PDF"].map((item, i) => (
                    <li key={i} className="flex items-center gap-3 text-lg">
                      <div className="bg-primary/20 p-1 rounded-full text-primary">
                        <CheckCircle2 className="h-5 w-5" />
                      </div>
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="pt-4">
                  <Link href="/sign-up">
                    <Button size="lg">Get Started Free</Button>
                  </Link>
                </div>
              </div>
              <div className="flex-1 w-full relative">
                <div className="aspect-[4/3] rounded-2xl bg-card border shadow-2xl overflow-hidden relative group">
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent pointer-events-none" />
                  {/* Mockup UI */}
                  <div className="p-6 flex flex-col h-full">
                    <div className="flex items-center gap-2 mb-6">
                      <div className="h-3 w-3 rounded-full bg-red-500" />
                      <div className="h-3 w-3 rounded-full bg-yellow-500" />
                      <div className="h-3 w-3 rounded-full bg-green-500" />
                    </div>
                    <div className="space-y-4 flex-1">
                      <div className="h-8 w-3/4 bg-muted rounded animate-pulse" />
                      <div className="h-32 w-full bg-muted rounded-xl animate-pulse" />
                      <div className="grid grid-cols-2 gap-4">
                        <div className="h-24 bg-muted rounded-xl animate-pulse" />
                        <div className="h-24 bg-muted rounded-xl animate-pulse" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-12 bg-muted/20">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
          <div className="flex items-center justify-center gap-2 font-bold text-lg mb-4 text-foreground">
            <Wand2 className="h-5 w-5 text-primary" />
            ViralContent Studio
          </div>
          <p>© {new Date().getFullYear()} ViralContent. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}