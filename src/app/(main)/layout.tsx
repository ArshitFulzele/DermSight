"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
import { HeartPulse, LayoutDashboard, Stethoscope, Bell, TrendingUp } from "lucide-react";
import { patient } from "@/lib/data";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/triage", icon: Stethoscope, label: "AI Triage" },
  { href: "/reminders", icon: Bell, label: "Reminders" },
  { href: "/progress", icon: TrendingUp, label: "Progress" },
];

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const avatarImage = PlaceHolderImages.find(img => img.id === 'avatar-1');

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
                {avatarImage && <AvatarImage src={avatarImage.imageUrl} data-ai-hint={avatarImage.imageHint} alt={patient.name} />}
                <AvatarFallback>{patient.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <div className="flex flex-col overflow-hidden">
                <span className="truncate font-semibold text-sidebar-foreground">{patient.name}</span>
                <span className="text-xs text-sidebar-foreground/70">Patient</span>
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
