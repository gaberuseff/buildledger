import {lazy, Suspense} from "react";
import type {QueryClient} from "@tanstack/react-query";
import {createRootRouteWithContext} from "@tanstack/react-router";
import ErrorPage from "../components/ErrorPage";
import NotFoundPage from "../components/NotFoundPage";

const Devtools = import.meta.env.DEV
  ? lazy(() => import("../components/Devtools"))
  : () => null;

// 1. عرف شكل الـ Context
export interface MyRouterContext {
  queryClient: QueryClient;
}

// 2. استخدم createRootRouteWithContext
export const Route = createRootRouteWithContext<MyRouterContext>()({
  shellComponent: RootDocument,
  errorComponent: ErrorPage,
  notFoundComponent: NotFoundPage,
});

function RootDocument({children}: {children: React.ReactNode}) {
  return (
    <>
      <div dir="rtl" className="min-h-screen">
        {children}
      </div>
      {import.meta.env.DEV && (
        <Suspense fallback={null}>
          <Devtools />
        </Suspense>
      )}
    </>
  );
}
