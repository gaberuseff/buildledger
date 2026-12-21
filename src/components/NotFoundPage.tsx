import {Link} from "@tanstack/react-router";

function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-4xl font-bold">404</h1>
      <p className="text-default-500">الصفحة غير موجودة.</p>
      <Link to="/" className="text-primary underline">
        الرجوع للصفحة الرئيسية
      </Link>
    </div>
  );
}

export default NotFoundPage;
