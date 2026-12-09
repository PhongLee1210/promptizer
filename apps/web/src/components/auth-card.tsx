import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { APP_CONFIG } from "@/config/app-config";

interface AuthCardProps {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthCard({ title, description, children, footer }: AuthCardProps) {
  return (
    <main className="flex min-h-svh">
      <div className="hidden border-r border-border bg-background lg:block lg:w-2/5">
        <div className="flex h-full flex-col items-center justify-center p-12 text-center">
          <div className="space-y-6">
            <Link href="/" aria-label={APP_CONFIG.name} className="mx-auto block w-fit">
              <span className="pz-tile grid size-20 place-items-center rounded-[14px] border border-(--pz-tile-border)">
                <Image src="/logo.svg" alt="" width={44} height={44} priority unoptimized />
              </span>
            </Link>
            <div className="space-y-2">
              <h2 className="text-[26px] font-semibold tracking-[-0.01em] text-foreground">{APP_CONFIG.name}</h2>
              <p className="text-[13.5px] leading-relaxed text-muted-foreground">{APP_CONFIG.meta.description}</p>
            </div>
          </div>
        </div>
      </div>
      <div className="flex w-full items-center justify-center bg-background p-8 lg:w-2/3">
        <div className="w-full max-w-md space-y-10 py-12">
          <div className="space-y-4 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            {description && <p className="mx-auto max-w-xl text-muted-foreground">{description}</p>}
          </div>
          <div className="space-y-4">
            {children}
            {footer && <div className="text-center text-sm text-muted-foreground">{footer}</div>}
          </div>
        </div>
      </div>
    </main>
  );
}
