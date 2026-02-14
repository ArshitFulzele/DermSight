"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect } from "react";
import { doc } from "firebase/firestore";
import { useUser, useDoc, useFirestore, useMemoFirebase } from "@/firebase";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarProvider,
  SidebarInset,
  SidebarFooter,
  SidebarTrigger
} from "@/components/ui/sidebar";
import { HeartPulse, LayoutDashboard, Stethoscope, Bell, TrendingUp, Cog, User } from "lucide-react";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

const navItems = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/triage", icon: Stethoscope, label: "AI Triage" },
  { href: "/reminders", icon: Bell, label: "Reminders" },
  { href: "/progress", icon: TrendingUp, label: "Progress" },
  { href: "/settings", icon: Cog, label: "Settings" },
];

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(
    () => (user ? doc(firestore, "users", user.uid) : null),
    [firestore, user]
  );
  const { data: userProfile } = useDoc(userProfileRef);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [isUserLoading, user, router]);

  useEffect(() => {
    if (userProfile?.themePreference) {
      document.documentElement.classList.remove("light", "dark");
      document.documentElement.classList.add(userProfile.themePreference);
    }
  }, [userProfile]);

  const avatarImage = PlaceHolderImages.find(img => img.id === 'avatar-1');

  if (isUserLoading || !user) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <HeartPulse className="animate-pulse h-12 w-12 text-primary" />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary">
              <HeartPulse className="size-6 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-semibold text-sidebar-foreground">DermSight</h1>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {navItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === item.href}
                  tooltip={{children: item.label, side: "right", align: "center"}}
                >
                  <Link href={item.href}>
                    <item.icon />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter className="p-4">
           <div className="flex items-center gap-3">
              <Avatar className="size-9">
                {avatarImage && <AvatarImage src={avatarImage.imageUrl} data-ai-hint={avatarImage.imageHint} alt={userProfile?.name || ""} />}
                <AvatarFallback>{userProfile ? userProfile.name.charAt(0) : <User />}</AvatarFallback>
              </Avatar>
              <div className="flex flex-col overflow-hidden">
                {userProfile ? (
                  <>
                    <span className="truncate font-semibold text-sidebar-foreground">{userProfile.name}</span>
                    <span className="text-xs text-sidebar-foreground/70">Patient</span>
                  </>
                ) : (
                  <>
                    <Skeleton className="h-5 w-24 mb-1" />
                    <Skeleton className="h-3 w-16" />
                  </>
                )}
              </div>
            </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className={cn("flex h-14 items-center gap-4 border-b bg-background/80 px-6 sticky top-0 z-30", "md:hidden")}>
          <SidebarTrigger />
          <h2 className="text-lg font-semibold">{navItems.find(item => pathname.startsWith(item.href))?.label}</h2>
        </header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
