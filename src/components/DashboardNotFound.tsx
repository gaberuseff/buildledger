import {Link} from "@tanstack/react-router";

function DashboardNotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-4xl font-bold">404</h1>
      <p className="text-default-500">الصفحة دي مش موجودة جوه الداشبورد.</p>
      <Link to="/" className="text-primary underline">
        الرجوع للرئيسية
      </Link>
    </div>
  );
}

export default DashboardNotFound;
