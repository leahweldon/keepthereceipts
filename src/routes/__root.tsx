import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useNavigate,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { SiteHeader } from "../components/SiteHeader";
import { CommandPalette } from "../components/CommandPalette";
import { InstallHint } from "../components/InstallHint";
import { NameGate } from "../components/NamePrompt";
import { Toaster } from "../components/ui/sonner";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { takeRedirect, useAuth } from "../lib/auth-store";
import { THEME_BOOT } from "../lib/theme";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-headline text-7xl">4<em>0</em>4</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex h-10 items-center justify-center rounded-full bg-foreground px-5 text-[13px] font-medium text-background hover:bg-coral"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex h-10 items-center justify-center rounded-full bg-foreground px-5 text-[13px] font-medium text-background hover:bg-coral"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-full border border-rule px-5 text-[13px] font-medium hover:border-coral"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). og:image and twitter:image are
    // set here on purpose: this roll's share picture is the same on every page.
    meta: [
      { name: "theme-color", content: "#F7F5F2" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "apple-mobile-web-app-title", content: "Receipts" },
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Receipts — a win diary" },
      { name: "description", content: "Log your wins at work so you have the receipts at review time." },
      { property: "og:title", content: "Receipts — a win diary" },
      { property: "og:description", content: "Log your wins at work so you have the receipts at review time." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://keepthereceipts.lovable.app" },
      { property: "og:image", content: "https://keepthereceipts.lovable.app/og.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://keepthereceipts.lovable.app/og.png" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&family=Instrument+Serif:ital@0;1&family=Geist+Mono:wght@400;500;600&display=swap" },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { ready, user } = useAuth();
  const router = useRouter();
  const navigate = useNavigate();
  const uid = user?.id;
  useEffect(() => {
    if (!ready) return;
    void router.invalidate();
    if (uid) {
      void queryClient.invalidateQueries();
      const next = takeRedirect();
      if (next) void navigate({ to: next, replace: true });
    }
  }, [ready, uid, router, queryClient, navigate]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <div aria-hidden className="no-print">
        <div className="glow -right-24 -top-24" style={{ background: "var(--glow-peach)" }} />
        <div className="glow -left-40 top-[35%]" style={{ background: "var(--glow-lilac)" }} />
        <div className="glow -bottom-32 -right-20" style={{ background: "var(--glow-mint)" }} />
      </div>
      <SiteHeader />
      <main className="mx-auto max-w-[1040px] px-5 pb-24 pt-10">
        <NameGate><Outlet /></NameGate>
      </main>
      <Toaster />
      <CommandPalette />
      <InstallHint />
    </QueryClientProvider>
  );
}
