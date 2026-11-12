import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { rememberRedirect, useAuth } from "@/lib/auth-store";
import { joinTab } from "@/lib/wins-api";
import { ErrorPanel, LoadingPanel } from "@/components/States";

export const Route = createFileRoute("/join/$code")({
  head: () => ({
    meta: [
      { title: "Join a tab — Receipts" },
      { name: "description", content: "You've been invited to a small, private tab on Receipts." },
      { property: "og:title", content: "Join a tab — Receipts" },
      { property: "og:description", content: "You've been invited to a small, private tab on Receipts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Join,
});

function Join() {
  const { code } = Route.useParams();
  const { ready, user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [error, setError] = useState("");
  const tried = useRef(false);

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      rememberRedirect(`/join/${code}`);
      void navigate({ to: "/auth", search: { redirect: `/join/${code}` }, replace: true });
      return;
    }
    if (tried.current) return;
    tried.current = true;
    joinTab(code)
      .then(async (id) => { await qc.invalidateQueries({ queryKey: ["tabs"] }); void navigate({ to: "/tab/$id", params: { id }, replace: true }); })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Couldn't join that tab"));
  }, [ready, user, code, navigate, qc]);

  if (error) return <div className="space-y-4"><ErrorPanel message={error} /><p className="text-center"><Link to="/tabs" className="label-mono underline decoration-red underline-offset-4 hover:text-red">Back to your tabs</Link></p></div>;
  return <LoadingPanel label="Opening the tab…" />;
}
