"use client";

import Link from "next/link";
import Image from "next/image";
import { SignInForm } from "../../components/signInPage";

export default function SignInPage() {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col gap-4 p-4 sm:p-6 md:p-10">
        <div className="flex justify-center gap-2 md:justify-start">
          <Link href="/" className="flex items-center gap-2 font-semibold text-slate-800 hover:opacity-80 transition-opacity">
            <Image src="/Logo/favicon-32x32.png" alt="JobBuddy" width={28} height={28} className="h-7 w-auto" />
            JobBuddy
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="mx-auto w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <SignInForm />
          </div>
        </div>
      </div>
      <div className="relative hidden lg:block bg-gradient-to-br from-[#E0F7F7] to-[#CDE4FF]">
        <Image
          src="/Logo/Logo.svg"
          alt="JobBuddy"
          fill
          className="m-auto h-auto w-3/4 object-contain"
        />
      </div>
    </div>
  );
}