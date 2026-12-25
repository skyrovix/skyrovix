import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/verify-certificate")({
  validateSearch: (search: Record<string, unknown>): { id?: string; cert?: string; intern?: string } => {
    const clean = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
    return {
      id: clean(search.id),
      cert: clean(search.cert),
      intern: clean(search.intern),
    };
  },
  beforeLoad: ({ search }) => {
    const targetId = search.id || search.cert || search.intern;
    if (targetId) {
      throw redirect({ to: "/verify/$id", params: { id: targetId }, replace: true });
    }
    throw redirect({ to: "/verify", replace: true });
  },
  component: () => null,
});
