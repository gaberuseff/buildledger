import {Toast} from "@heroui/react";
import type {QueryClient} from "@tanstack/react-query";
import {createRootRouteWithContext} from "@tanstack/react-router";
import {lazy, Suspense} from "react";
import ErrorPage from "../components/ErrorPage";
import NotFoundPage from "../components/NotFoundPage";

const Devtools = import.meta.env.DEV
  ? lazy(() => import("../components/Devtools"))
  : () => null;

export interface MyRouterContext {
  queryClient: QueryClient;
}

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
        <Toast.Provider placement="top end" maxVisibleToasts={3} />
      </div>
      {import.meta.env.DEV && (
        <Suspense fallback={null}>
          <Devtools />
        </Suspense>
      )}
    </>
  );
}
