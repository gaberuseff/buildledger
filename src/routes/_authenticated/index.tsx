import {createFileRoute} from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="space-y-4">
      <div>مرحبا بكم في الصفحة الرئيسية</div>
    </div>
  );
}
