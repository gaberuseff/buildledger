import {Button, Card} from "@heroui/react";
import type {ErrorComponentProps} from "@tanstack/react-router";

function ErrorPage({error, reset}: ErrorComponentProps) {
  const message = error instanceof Error ? error.message : "حدث خطأ غير متوقع";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
      <Card
        className="flex flex-col items-center gap-4 p-8 min-w-md"
        variant="secondary">
        <h1 className="text-2xl font-bold text-danger">حدث خطأ ما</h1>
        <p className="text-default-500">{message}</p>
        <Button onClick={() => reset()}>حاول مرة أخرى</Button>
      </Card>
    </div>
  );
}

export default ErrorPage;
