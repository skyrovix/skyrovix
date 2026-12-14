import { Outlet, createFileRoute, useRouterState } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PromotionalPopup } from "@/components/PromotionalPopup";
import { ScrollProgressBar, PageTransition } from "@/components/motion";

export const Route = createFileRoute("/_navbar-layout")({
  component: () => {
    const router = useRouterState();
    const isHome = router.location.pathname === "/";

    return (
      <>
        <ScrollProgressBar />
        <div className="w-full">
          <Navbar />
          <main className={isHome ? "pt-0" : "pt-20"}>
            <PageTransition routeKey={router.location.pathname}>
              <Outlet />
            </PageTransition>
          </main>
          <Footer />
        </div>
        <PromotionalPopup />
      </>
    );
  },
});
