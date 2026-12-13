import Image from "next/image";
import { LoginForm } from "@/components/login-form";

/** The `login-03` page shell around the sign-in or sign-up form. */
export function AuthPage({ mode }: { mode: "signin" | "signup" }) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-linear-to-br from-stone-50 via-orange-50/40 to-stone-100 p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex items-center gap-2 self-center font-medium">
          <Image
            alt=""
            className="size-6 rounded-md"
            height={24}
            src="/icon-192.png"
            width={24}
          />
          LN1
        </div>
        <LoginForm mode={mode} />
      </div>
    </div>
  );
}
