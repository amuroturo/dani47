import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from 'wouter';
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";

import Landing from "@/pages/Landing";
import Dashboard from "@/pages/Dashboard";
import Generate from "@/pages/Generate";
import History from "@/pages/History";
import HistoryDetail from "@/pages/HistoryDetail";
import Analyze from "@/pages/Analyze";
import Settings from "@/pages/Settings";
import Billing from "@/pages/Billing";
import Templates from "@/pages/Templates";
import TrendHunter from "@/pages/TrendHunter";
import CompetitorAnalysis from "@/pages/CompetitorAnalysis";
import ContentCalendar from "@/pages/ContentCalendar";
import WorkspacePage from "@/pages/Workspace";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

// Resolve key from host
const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "hsl(158 100% 50%)",
    colorForeground: "hsl(0 0% 98%)",
    colorMutedForeground: "hsl(240 5% 64.9%)",
    colorDanger: "hsl(0 62.8% 30.6%)",
    colorBackground: "hsl(240 10% 3.9%)",
    colorInput: "hsl(240 3.7% 15.9%)",
    colorInputForeground: "hsl(0 0% 98%)",
    colorNeutral: "hsl(240 3.7% 15.9%)",
    fontFamily: "'Inter', sans-serif",
    borderRadius: "0.5rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-[#0A0A0A] border border-[#1A1A1A] rounded-2xl w-[440px] max-w-full overflow-hidden shadow-2xl",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-white font-bold text-2xl",
    headerSubtitle: "text-gray-400",
    socialButtonsBlockButtonText: "text-white font-medium",
    formFieldLabel: "text-gray-300 font-medium",
    footerActionLink: "text-[#00FF9D] font-medium hover:text-[#00CC7D]",
    footerActionText: "text-gray-400",
    dividerText: "text-gray-500",
    identityPreviewEditButton: "text-[#00FF9D]",
    formFieldSuccessText: "text-[#00FF9D]",
    alertText: "text-red-400",
    logoBox: "flex justify-center mb-4",
    logoImage: "h-12 w-12",
    socialButtonsBlockButton: "border-[#2A2A2A] bg-[#111111] hover:bg-[#1A1A1A] text-white",
    formButtonPrimary: "bg-[#00FF9D] text-black hover:bg-[#00CC7D] font-bold shadow-[0_0_15px_rgba(0,255,157,0.3)]",
    formFieldInput: "bg-[#111111] border-[#2A2A2A] text-white placeholder-gray-600 focus:border-[#00FF9D] focus:ring-1 focus:ring-[#00FF9D]",
    footerAction: "bg-[#050505] border-t border-[#1A1A1A]",
    dividerLine: "bg-[#2A2A2A]",
    alert: "bg-red-950/30 border border-red-900/50",
    otpCodeFieldInput: "bg-[#111111] border-[#2A2A2A] text-white",
    formFieldRow: "mb-4",
    main: "p-8",
  },
};

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#050505] px-4 relative overflow-hidden">
      <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_center,rgba(0,255,157,0.05)_0%,transparent_50%)]" />
      <div className="relative z-10">
        <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
      </div>
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#050505] px-4 relative overflow-hidden">
      <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_center,rgba(0,255,157,0.05)_0%,transparent_50%)]" />
      <div className="relative z-10">
        <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
      </div>
    </div>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/dashboard" />
      </Show>
      <Show when="signed-out">
        <Landing />
      </Show>
    </>
  );
}

// Protected route wrapper
function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  return (
    <>
      <Show when="signed-in">
        <Component />
      </Show>
      <Show when="signed-out">
        <Redirect to="/" />
      </Show>
    </>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: "Welcome to ViralContent",
            subtitle: "Sign in to access your studio",
          },
        },
        signUp: {
          start: {
            title: "Create your studio",
            subtitle: "Start generating viral content",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <Switch>
          <Route path="/" component={HomeRedirect} />
          <Route path="/sign-in/*?" component={SignInPage} />
          <Route path="/sign-up/*?" component={SignUpPage} />
          
          <Route path="/dashboard">
            <ProtectedRoute component={Dashboard} />
          </Route>
          <Route path="/generate">
            <ProtectedRoute component={Generate} />
          </Route>
          <Route path="/history">
            <ProtectedRoute component={History} />
          </Route>
          <Route path="/history/:id">
            <ProtectedRoute component={HistoryDetail} />
          </Route>
          <Route path="/analyze">
            <ProtectedRoute component={Analyze} />
          </Route>
          <Route path="/settings">
            <ProtectedRoute component={Settings} />
          </Route>
          <Route path="/billing">
            <ProtectedRoute component={Billing} />
          </Route>
          <Route path="/templates">
            <ProtectedRoute component={Templates} />
          </Route>
          <Route path="/trends">
            <ProtectedRoute component={TrendHunter} />
          </Route>
          <Route path="/competitor">
            <ProtectedRoute component={CompetitorAnalysis} />
          </Route>
          <Route path="/calendar">
            <ProtectedRoute component={ContentCalendar} />
          </Route>
          <Route path="/workspace">
            <ProtectedRoute component={WorkspacePage} />
          </Route>
          
          <Route component={NotFound} />
        </Switch>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="viralcontent-theme">
      <TooltipProvider>
        <WouterRouter base={basePath}>
          <ClerkProviderWithRoutes />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </ThemeProvider>
  );
}

export default App;