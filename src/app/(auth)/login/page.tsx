
import { Suspense } from "react";
import AuthForm from "@/components/auth/AuthForm";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-96" />}>
      <AuthForm mode="login" />
    </Suspense>
  );
}
