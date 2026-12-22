import {
  Button,
  Card,
  FieldError,
  Form,
  Input,
  Label,
  Spinner,
  TextField,
} from "@heroui/react";
import {zodResolver} from "@hookform/resolvers/zod";
import {useForm} from "react-hook-form";
import {loginSchema, type LoginFormData} from "../../../schemas/auth.schema";
import {useLogin} from "../hooks/useLogin";

function LoginForm() {
  const {
    register,
    handleSubmit,
    formState: {errors},
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "dev.gaber@gmail.com",
      password: "12345678",
    },
  });

  const {login, isLoggingIn} = useLogin();

  const onSubmit = async (data: LoginFormData) => {
    login(data);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4">
      <Card className="w-full max-w-md px-6 py-8" variant="secondary">
        <div>
          <h1 className="text-center text-2xl font-bold">تسجيل الدخول</h1>
          <p className="text-center text-sm text-muted-foreground">
            أدخل بياناتك لتسجيل الدخول إلى حسابك
          </p>
        </div>
        <Form
          className="flex w-full flex-col gap-4"
          validationBehavior="aria"
          onSubmit={handleSubmit(onSubmit)}>
          <TextField
            fullWidth
            isRequired
            isInvalid={!!errors.email}
            name="email"
            type="email"
            className="space-y-1">
            <Label>البريد الإلكتروني</Label>
            <Input
              autoComplete="email"
              placeholder="john@example.com"
              {...register("email")}
            />
            <FieldError>{errors.email?.message}</FieldError>
          </TextField>

          <TextField
            fullWidth
            isRequired
            isInvalid={!!errors.password}
            name="password"
            type="password"
            className="space-y-1">
            <Label>كلمة المرور</Label>
            <Input
              autoComplete="current-password"
              placeholder="ادخل كلمة المرور"
              {...register("password")}
            />
            <FieldError>{errors.password?.message}</FieldError>
          </TextField>

          <div className="flex gap-2 pt-2">
            <Button type="submit" className="w-full" isPending={isLoggingIn}>
              {isLoggingIn && <Spinner color="current" size="sm" />}
              تسجيل الدخول
            </Button>
          </div>
        </Form>
      </Card>
    </div>
  );
}

export default LoginForm;
