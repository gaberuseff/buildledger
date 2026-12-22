import {createFileRoute, Outlet, redirect} from "@tanstack/react-router";
import {currentUserQueryOptions} from "../../features/auth/queries/authQueryOptions";

export const Route = createFileRoute("/_auth")({
  beforeLoad: async ({context}) => {
    const user = await context.queryClient.ensureQueryData(
      currentUserQueryOptions(),
    );

    if (user) {
      throw redirect({to: "/"});
    }
  },
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="">
      {/* <h1>Hello "/_auth"!</h1> */}
      <Outlet />
    </div>
  );
}
