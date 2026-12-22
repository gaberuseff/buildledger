import {createFileRoute, Outlet, redirect} from "@tanstack/react-router";
import DashboardNotFound from "../../components/DashboardNotFound";
import Sidebar from "../../components/Sidebar";
import {currentUserQueryOptions} from "../../features/auth/queries/authQueryOptions";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async ({context}) => {
    const user = await context.queryClient.ensureQueryData(
      currentUserQueryOptions(),
    );

    // if (!user) {
    //   throw redirect({to: "/login"});
    // }

    return {user};
  },

  component: RouteComponent,
  notFoundComponent: DashboardNotFound,
});

function RouteComponent() {
  return (
    <div className="flex h-screen bg-background">
      <div className="shrink-0 bg-surface m-4 rounded-(--sidebar-radius)">
        <Sidebar />
      </div>

      <main className="flex flex-1 flex-col p-4">
        <Outlet />
      </main>
    </div>
  );
}
