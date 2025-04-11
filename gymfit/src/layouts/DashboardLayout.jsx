"use client"

import { useState, useEffect } from "react"
import { Outlet, useNavigate, useLocation } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { ScheduleProvider } from "../contexts/ScheduleContext"
import { ChatProvider } from "../contexts/ChatContext"
import { NotificationProvider } from "../contexts/NotificationContext"
import { InventoryProvider } from "../contexts/InventoryContext"

import { Button } from "@/components/ui/button"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Calendar,
  ChevronDown,
  Dumbbell,
  Home,
  LogOut,
  MessageSquare,
  Settings,
  User,
  Users,
  Wallet,
} from "lucide-react"
import NotificationsPopover from "../components/NotificationsPopover"

const DashboardLayout = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [currentPath, setCurrentPath] = useState("")

  useEffect(() => {
    setCurrentPath(location.pathname)
  }, [location])

  const handleLogout = () => {
    logout()
    navigate("/login")
  }

  // Navigation items based on user role
  const getNavItems = () => {
    const baseItems = [
      {
        title: "Dashboard",
        icon: Home,
        path: `/${user.role}/dashboard`,
      },
    ]

    if (user.role === "client" || user.role === "trainer") {
      baseItems.push(
        {
          title: "Schedule",
          icon: Calendar,
          path: `/${user.role}/schedule`,
        },
        {
          title: "Chat",
          icon: MessageSquare,
          path: `/${user.role}/chat`,
        },
      )
    }

    if (user.role === "admin" || user.role === "owner") {
      baseItems.push(
        {
          title: "Users",
          icon: Users,
          path: `/${user.role === "admin" ? "admin/users" : "owner/members"}`,
        },
        {
          title: "Inventory",
          icon: Dumbbell,
          path: `/${user.role}/inventory`,
        },
        {
          title: "Payments",
          icon: Wallet,
          path: `/${user.role}/payments`,
        },
      )

      // Add chat for owner
      if (user.role === "owner") {
        baseItems.push({
          title: "Chat Support",
          icon: MessageSquare,
          path: "/owner/chat",
        })
      }
    }

    return baseItems
  }

  return (
    <ScheduleProvider>
      <ChatProvider>
        <NotificationProvider>
          <InventoryProvider>
            <SidebarProvider>
              <div className="flex h-screen w-full bg-background">
                <Sidebar className="shadow-xl border-r border-border/30">
                  <SidebarHeader className="flex items-center px-4 py-3">
                    <div className="flex items-center space-x-2">
                      <div className="bg-primary/10 p-1.5 rounded-md">
                        <Dumbbell className="h-5 w-5 text-primary" />
                      </div>
                      <h1 className="text-xl font-bold">GymFit</h1>
                    </div>
                  </SidebarHeader>

                  <SidebarContent>
                    <SidebarMenu>
                      {getNavItems().map((item) => (
                        <SidebarMenuItem key={item.path}>
                          <SidebarMenuButton
                            asChild
                            isActive={currentPath === item.path}
                            onClick={() => navigate(item.path)}
                            className="transition-all duration-200 hover:translate-x-1"
                          >
                            <button>
                              <item.icon className="h-5 w-5" />
                              <span>{item.title}</span>
                            </button>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </SidebarMenu>
                  </SidebarContent>

                  <SidebarFooter className="p-4">
                    <div className="flex items-center justify-between">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            className="flex items-center space-x-2 w-full justify-start px-2 hover:bg-primary/5"
                          >
                            <Avatar className="h-8 w-8 avatar-enhanced">
                              <AvatarImage src={user?.avatar} alt={user?.name} />
                              <AvatarFallback>{user?.name?.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col items-start text-sm">
                              <span className="font-medium">{user?.name}</span>
                              <span className="text-xs text-muted-foreground capitalize">{user?.role}</span>
                            </div>
                            <ChevronDown className="h-4 w-4 ml-auto" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56 shadow-lg animate-fade-in">
                          <DropdownMenuLabel>My Account</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="cursor-pointer">
                            <User className="mr-2 h-4 w-4" />
                            <span>Profile</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem className="cursor-pointer">
                            <Settings className="mr-2 h-4 w-4" />
                            <span>Settings</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={handleLogout}
                            className="cursor-pointer text-destructive focus:text-destructive"
                          >
                            <LogOut className="mr-2 h-4 w-4" />
                            <span>Log out</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </SidebarFooter>
                </Sidebar>

                <div className="flex flex-col flex-1 w-full overflow-hidden">
                  <header className="flex items-center justify-between px-6 py-4 border-b border-border/30 shadow-sm w-full bg-background/95 backdrop-blur-sm">
                    <div className="flex items-center">
                      <SidebarTrigger />
                      <h1 className="text-xl font-semibold ml-4">
                        {getNavItems().find((item) => item.path === currentPath)?.title || "Dashboard"}
                      </h1>
                    </div>

                    <div className="flex items-center space-x-4">
                      <NotificationsPopover />

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="rounded-full hover:bg-primary/5">
                            <Avatar className="h-8 w-8 avatar-enhanced">
                              <AvatarImage src={user?.avatar} alt={user?.name} />
                              <AvatarFallback>{user?.name?.charAt(0)}</AvatarFallback>
                            </Avatar>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="shadow-lg animate-fade-in">
                          <DropdownMenuLabel>My Account</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="cursor-pointer">
                            <User className="mr-2 h-4 w-4" />
                            <span>Profile</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem className="cursor-pointer">
                            <Settings className="mr-2 h-4 w-4" />
                            <span>Settings</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={handleLogout}
                            className="cursor-pointer text-destructive focus:text-destructive"
                          >
                            <LogOut className="mr-2 h-4 w-4" />
                            <span>Log out</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </header>

                  <main className="flex-1 overflow-y-auto p-6 w-full bg-background/50">
                    <div className="animate-fade-in">
                      <Outlet />
                    </div>
                  </main>
                </div>
              </div>
            </SidebarProvider>
          </InventoryProvider>
        </NotificationProvider>
      </ChatProvider>
    </ScheduleProvider>
  )
}

export default DashboardLayout
