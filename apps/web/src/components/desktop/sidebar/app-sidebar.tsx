"use client";

import Image from "next/image";
import Link from "next/link";
import { MoonIcon, SunIcon } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import type { AuthUser } from "@promptizer/shared";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { APP_CONFIG } from "@/config/app-config";
import { useSetThemeMode, useThemeMode } from "@/hooks/use-theme-mode";
import { sidebarItems } from "@/navigation/sidebar/sidebar-items";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";
import { NavMain } from "./nav-main";
import { NavUser } from "./nav-user";

const LOGO_SIZE_PX = 30;

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  user: AuthUser;
}

function SidebarThemeToggle() {
  const mode = useThemeMode();
  const setThemeMode = useSetThemeMode();
  const label = mode === "dark" ? "Switch to light theme" : "Switch to dark theme";

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          onClick={() => setThemeMode(mode === "dark" ? "light" : "dark")}
          aria-label={label}
          tooltip={label}
          className="group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:mx-auto"
        >
          {mode === "dark" ? <MoonIcon aria-hidden="true" /> : <SunIcon aria-hidden="true" />}
          <span>Theme</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

export function AppSidebar({ user, ...props }: AppSidebarProps) {
  const { sidebarVariant, sidebarCollapsible, isSynced } = usePreferencesStore(
    useShallow((state) => ({
      sidebarVariant: state.values.sidebar_variant,
      sidebarCollapsible: state.values.sidebar_collapsible,
      isSynced: state.isSynced,
    })),
  );

  const variant = isSynced ? sidebarVariant : props.variant;
  const collapsible = isSynced ? sidebarCollapsible : props.collapsible;

  return (
    <Sidebar {...props} variant={variant} collapsible={collapsible}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:mx-auto"
            >
              <Link prefetch={false} href="/prompts">
                <Image src="/logo.svg" alt="" width={LOGO_SIZE_PX} height={LOGO_SIZE_PX} priority unoptimized />
                <span className="text-base font-semibold">{APP_CONFIG.name}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain groups={sidebarItems} />
      </SidebarContent>
      <SidebarFooter>
        <SidebarThemeToggle />
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  );
}
