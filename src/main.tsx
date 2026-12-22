import "@fontsource-variable/cairo";
import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import "./styles/index.css";

import {QueryClient, QueryClientProvider} from "@tanstack/react-query";
import {RouterProvider, createRouter} from "@tanstack/react-router";
import {authKeys} from "./features/auth/queries/authQueryOptions";
import {routeTree} from "./routeTree.gen";
import {supabase} from "./services/supabase";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
      staleTime: 1000 * 60 * 5,
    },
  },
});

// 2. إنشاء الـ Router مع تمرير الـ context
const router = createRouter({
  routeTree,
  context: {
    queryClient,
  },
  defaultPreload: "intent", // بيعمل preload لما تعمل hover على اللينك
  defaultPreloadStaleTime: 0, // مهم مع TanStack Query عشان يسيب إدارة الـ caching للـ QueryClient
});

// مزامنة تسجيل الخروج أو انتهاء الجلسة مع كاش TanStack Query والـ Router
supabase.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT") {
    queryClient.setQueryData(authKeys.currentUser, null);
    router.invalidate();
  }
});

// 3. تسجيل الـ Router عشان الـ Type Safety في المشروع كله
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
