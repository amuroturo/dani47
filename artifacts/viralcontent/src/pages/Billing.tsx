import { useState } from "react";
import { Shell } from "@/components/layout/Shell";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Check, CreditCard, Zap, Crown, Building2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const PLANS = [
  {
    name: "Free",
    slug: "free",
    monthlyPrice: 0,
    annualPrice: 0,
    credits: 10,
    features: ["10 credits/month", "Basic content generation", "Community support"],
    icon: Zap,
    popular: false,
  },
  {
    name: "Starter",
    slug: "starter",
    monthlyPrice: 19,
    annualPrice: 190,
    credits: 100,
    features: ["100 credits/month", "All content tools", "Viral score engine", "Template marketplace", "Email support"],
    icon: CreditCard,
    popular: false,
  },
  {
    name: "Pro",
    slug: "pro",
    monthlyPrice: 49,
    annualPrice: 490,
    credits: 500,
    features: ["500 credits/month", "Everything in Starter", "Trend hunter", "Competitor analysis", "Content calendar", "Auto repurposing", "Priority support"],
    icon: Crown,
    popular: true,
  },
  {
    name: "Agency",
    slug: "agency",
    monthlyPrice: 149,
    annualPrice: 1490,
    credits: 2000,
    features: ["2000 credits/month", "Everything in Pro", "Team workspace (25 members)", "Custom templates", "API access", "Dedicated account manager", "White-label reports"],
    icon: Building2,
    popular: false,
  },
];

export default function Billing() {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");
  const [loading, setLoading] = useState<string | null>(null);
  const { toast } = useToast();

  const handleSubscribe = async (planSlug: string) => {
    setLoading(planSlug);
    try {
      const res = await fetch("/api/billing/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planSlug, billingCycle, provider: "stripe" }),
      });
      if (res.ok) {
        toast({ title: "Subscription activated!", description: `You're now on the ${planSlug} plan.` });
      } else {
        const data = await res.json();
        toast({ title: "Error", description: data.error, variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Failed to subscribe. Please try again.", variant: "destructive" });
    } finally {
      setLoading(null);
    }
  };

  return (
    <Shell>
      <div className="flex-1 p-8 pt-6 space-y-8 overflow-y-auto">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">Plans & Pricing</h2>
          <p className="text-muted-foreground">Choose the plan that fits your content creation needs</p>
        </div>

        <div className="flex justify-center">
          <Tabs value={billingCycle} onValueChange={(v) => setBillingCycle(v as "monthly" | "annual")}>
            <TabsList>
              <TabsTrigger value="monthly">Monthly</TabsTrigger>
              <TabsTrigger value="annual">
                Annual <Badge variant="secondary" className="ml-2 text-xs">Save 20%</Badge>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 max-w-6xl mx-auto">
          {PLANS.map((plan) => {
            const price = billingCycle === "monthly" ? plan.monthlyPrice : Math.round(plan.annualPrice / 12);
            return (
              <Card key={plan.slug} className={`relative flex flex-col ${plan.popular ? "border-primary shadow-lg shadow-primary/10" : ""}`}>
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-primary text-primary-foreground">Most Popular</Badge>
                  </div>
                )}
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <plan.icon className="h-5 w-5 text-primary" />
                    <CardTitle>{plan.name}</CardTitle>
                  </div>
                  <CardDescription>
                    <span className="text-3xl font-bold text-foreground">${price}</span>
                    <span className="text-muted-foreground">/mo</span>
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <ul className="space-y-2">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2 text-sm">
                        <Check className="h-4 w-4 text-primary shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter>
                  <Button
                    className="w-full"
                    variant={plan.popular ? "default" : "outline"}
                    disabled={loading !== null}
                    onClick={() => handleSubscribe(plan.slug)}
                  >
                    {loading === plan.slug ? "Processing..." : plan.monthlyPrice === 0 ? "Current Plan" : "Subscribe"}
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>
    </Shell>
  );
}
