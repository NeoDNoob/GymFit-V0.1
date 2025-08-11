import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  Dumbbell,
  ClipboardList,
  Settings,
  LogOut,
  MessageSquare,
  User,
  Package,
  CreditCard,
  BarChart,
  UserPlus,
  ChevronLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function AppSidebar({ isCollapsed, onCollapse }) {
  const { user } = useAuth();
  const location = useLocation();

  // Navigation items based on user role
  const getNavItems = (role) => {
    // Normalize role to handle both "trainer" and "trainor"
    const normalizedRole = role?.toLowerCase();

    switch (normalizedRole) {
      case "admin":
        return [
          {
            title: "Main",
            items: [
              {
                title: "Dashboard",
                href: "/admin/dashboard",
                icon: LayoutDashboard,
              },
              {
                title: "Users",
                href: "/admin/users",
                icon: Users,
              },
              {
                title: "Sign-up Requests",
                href: "/admin/signup-requests",
                icon: UserPlus,
              },
            ],
          },
          {
            title: "Business",
            items: [
              {
                title: "Payments",
                href: "/admin/payments",
                icon: CreditCard,
              },
            ],
          },
          {
            title: "Reports",
            items: [
              {
                title: "Analytics",
                href: "/admin/reports",
                icon: BarChart,
              },
            ],
          },
        ];
      case "trainer":
      case "trainor":
        return [
          {
            title: "Main",
            items: [
              {
                title: "Dashboard",
                href: "/trainer/dashboard",
                icon: LayoutDashboard,
              },
              {
                title: "Schedule",
                href: "/trainer/schedule",
                icon: CalendarDays,
              },
            ],
          },
          {
            title: "Communication",
            items: [
              {
                title: "Chat",
                href: "/trainer/chat",
                icon: MessageSquare,
                disabled: true,
              },
            ],
          },
        ];
      case "trainee":
        return [
          {
            title: "Main",
            items: [
              {
                title: "Dashboard",
                href: "/client/dashboard",
                icon: LayoutDashboard,
              },
              {
                title: "Schedule",
                href: "/client/schedule",
                icon: CalendarDays,
              },
            ],
          },
          {
            title: "Communication",
            items: [
              {
                title: "Chat",
                href: "/client/chat",
                icon: MessageSquare,
              },
            ],
          }
        ];
      case "owner":
        return [
          {
            title: "Main",
            items: [
              {
                title: "Dashboard",
                href: "/owner/dashboard",
                icon: LayoutDashboard,
              },
              {
                title: "Members",
                href: "/owner/members",
                icon: Users,
              },
              {
                title: "Staff",
                href: "/owner/staff",
                icon: User,
              },
            ],
          },
          {
            title: "Business",
            items: [
              {
                title: "Payments",
                href: "/owner/payments",
                icon: CreditCard,
              },
              {
                title: "Inventory",
                href: "/owner/inventory",
                icon: Package,
              },
              {
                title: "Reports",
                href: "/owner/reports",
                icon: BarChart,
              },
            ],
          },
        ];
      default:
        return [
          {
            title: "Main",
            items: [
              {
                title: "Dashboard",
                href: "/dashboard",
                icon: LayoutDashboard,
              },
            ],
          },
        ];
    }
  };

  const menuItems = getNavItems(user?.role);

  return (
    <div className="h-full w-full border-r bg-background">
      <div className="flex h-full flex-col">
        <div className="h-16 flex items-center px-6" style={{ backgroundColor: '#dc2626' }}>
          <div className="flex items-center gap-3 w-full justify-between">
            <div className="flex items-center w-full justify-center">
              <div className="relative flex flex-col items-center w-full">
                <img
                  src="/_logo.png"
                  alt="GymFit"
                  className={cn(
                    `object-contain rounded-full bg-background transition-all duration-300 ${isCollapsed ? 'w-8 h-8' : 'w-14 h-14'}`
                  )}
                />
              </div>
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {menuItems.map((group) => (
            <div key={group.title} className="space-y-3">
              {!isCollapsed && (
                <div className="px-2 text-xs font-medium text-muted-foreground">
                  {group.title}
                </div>
              )}
              <div className="space-y-2">
                {group.items.map((item) => (
                  <Link
                    key={item.title}
                    to={item.href}
                    className={cn(
                      "flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors",
                      location.pathname === item.href
                        ? "bg-muted text-foreground"
                        : "hover:bg-accent hover:text-accent-foreground"
                    )}
                  >
                    <item.icon className="h-4 w-4 text-red-600" />
                    {!isCollapsed && <span>{item.title}</span>}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="border-t p-4">
          {!isCollapsed && (
            <div className="flex flex-col items-center gap-1 text-center">
              <span className="text-sm text-muted-foreground">© {new Date().getFullYear()}</span>
              <span className="text-xs text-muted-foreground">GymFit v0.1</span>
            </div>
          )}
          {isCollapsed && (
            <div className="flex justify-center">
              <span className="text-xs text-muted-foreground">©</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
