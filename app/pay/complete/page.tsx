import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";

const INDURA_WEBSITE_URL = "https://www.indurahealth.com/";
const INDURA_LOGO_URL =
  "https://res.cloudinary.com/dcxdrsgjs/image/upload/v1762925839/Group_phh0r8.svg";

export const metadata: Metadata = {
  title: "Payment · Indura",
  description: "Your payment is being confirmed.",
};``

export default function PaymentCompletePage() {
  return (
    <main className="min-h-dvh bg-[#F4F6F6] dark:bg-gray-950 flex items-center justify-center px-5 py-6">
      <div className="w-full max-w-[400px] rounded-3xl bg-white dark:bg-gray-900 px-8 py-10 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04),0_16px_40px_rgba(16,24,40,0.06)]">
        <div className="mb-7 flex items-center justify-center gap-2">
          <img
            src={INDURA_LOGO_URL}
            alt=""
            width={28}
            height={28}
            className="h-7 w-7"
          />
          <span className="text-lg font-semibold tracking-tight text-[#009688]">
            Indura
          </span>
        </div>

        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#009688]/10">
          <Check
            className="h-7 w-7 text-[#009688]"
            strokeWidth={2.25}
            aria-hidden
          />
        </div>

        <h1 className="text-[1.75rem] font-semibold tracking-tight text-[#111827] dark:text-white">
          Thank you
        </h1>
        <p className="mx-auto mt-3 max-w-[16rem] text-[15px] leading-relaxed text-[#6B7280] dark:text-gray-400">
          We’re confirming your payment. You can close this page.
        </p>

        <Link
          href={INDURA_WEBSITE_URL}
          className="mt-8 inline-flex text-sm font-medium text-[#009688] hover:text-[#00796B]"
        >
          indurahealth.com
        </Link>
      </div>
    </main>
  );
}
