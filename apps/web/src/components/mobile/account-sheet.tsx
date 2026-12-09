"use client";

import Link from "next/link";
import { KeyRoundIcon, LogOutIcon, MoonIcon, SunIcon } from "lucide-react";
import type { AuthUser } from "@promptizer/shared";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { UserAvatar } from "@/components/user-avatar";
import { useSignOut } from "@/hooks/use-sign-out";
import { useSetThemeMode, useThemeMode } from "@/hooks/use-theme-mode";

interface AccountSheetProps {
  user: AuthUser;
}

const SHEET_ROW_CLASS = "h-12 w-full justify-start gap-3 text-sm";

export function AccountSheet({ user }: AccountSheetProps) {
  const signOut = useSignOut();
  const mode = useThemeMode();
  const setThemeMode = useSetThemeMode();
  const nextMode = mode === "dark" ? "light" : "dark";
  const ModeIcon = mode === "dark" ? SunIcon : MoonIcon;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button type="button" variant="ghost" size="icon" aria-label={`Account menu for ${user.name}`}>
          <UserAvatar name={user.name} />
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="gap-0 rounded-t-2xl pz-l1 pb-[env(safe-area-inset-bottom)]">
        <SheetHeader>
          <SheetTitle className="truncate">{user.name}</SheetTitle>
          <SheetDescription className="truncate">{user.email}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-1 px-2 pb-2">
          <Button asChild variant="ghost" className={SHEET_ROW_CLASS}>
            <Link href="/account/password">
              <KeyRoundIcon aria-hidden="true" className="size-5" />
              Change password
            </Link>
          </Button>
          <Button type="button" variant="ghost" className={SHEET_ROW_CLASS} onClick={() => setThemeMode(nextMode)}>
            <ModeIcon aria-hidden="true" className="size-5" />
            Switch to {nextMode} mode
          </Button>
          <Button type="button" variant="ghost" className={SHEET_ROW_CLASS} onClick={signOut}>
            <LogOutIcon aria-hidden="true" className="size-5" />
            Sign out
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
