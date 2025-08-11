"use client"

import { useState, useEffect } from "react"
import { Outlet, useNavigate, useLocation } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { ScheduleProvider } from "../contexts/ScheduleContext"
import { ChatProvider } from "../contexts/ChatContext"
import { NotificationProvider } from "../contexts/NotificationContext"
import { InventoryProvider } from "../contexts/InventoryContext"

import { AppSidebar } from "@/components/AppSidebar"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Bell, ChevronDown, Menu } from "lucide-react"
import NotificationsPopover from "../components/NotificationsPopover"
import { cn } from "@/lib/utils"
import { useIsMobile } from "../hooks/use-mobile"
import { Sheet, SheetContent } from "@/components/ui/sheet"

const DashboardLayout = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [isCollapsed, setIsCollapsed] = useState(false)
  const isMobile = useIsMobile();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Add debug logging
  useEffect(() => {
    console.log('DashboardLayout mounted')
    console.log('Current path:', location.pathname)
    console.log('User role:', user?.role)
  }, [location.pathname, user?.role])

  // Disable back button functionality
  useEffect(() => {
    const handleBackButton = (e) => {
      if (location.pathname === "/dashboard") {
        e.preventDefault()
        window.history.pushState(null, "", window.location.href)
      }
    }

    window.history.pushState(null, "", window.location.href)
    window.addEventListener("popstate", handleBackButton)

    return () => {
      window.removeEventListener("popstate", handleBackButton)
    }
  }, [location.pathname])

  const handleLogout = () => {
    logout()
    navigate("/login")
  }

  return (
    <ScheduleProvider>
      <ChatProvider>
        <NotificationProvider>
          <InventoryProvider>
            <div className="flex h-screen w-full bg-background">
              {/* Sidebar for desktop */}
              {!isMobile && (
                <div className={`fixed h-full transition-all duration-300 ${isCollapsed ? 'w-20' : 'w-64'}`}>
                  <AppSidebar isCollapsed={isCollapsed} onCollapse={() => setIsCollapsed(!isCollapsed)} />
                </div>
              )}
              {/* Sidebar as drawer for mobile */}
              {isMobile && (
                <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
                  <SheetContent side="left" className="p-0 w-64 max-w-full">
                    <AppSidebar isCollapsed={false} onCollapse={() => setMobileSidebarOpen(false)} />
                  </SheetContent>
                </Sheet>
              )}
              {/* Main Content */}
              <div className={`flex-1 flex flex-col min-h-0 transition-all duration-300 ${!isMobile ? (isCollapsed ? 'ml-20' : 'ml-64') : ''}`}>
                {/* Header */}
                <header className="sticky top-0 z-40 h-16 border-b bg-gradient-to-br from-primary via-primary-dark to-black">
                  <div className="flex h-full items-center justify-between px-6">
                    <div className="flex items-center gap-2">
                      {/* Sidebar trigger for desktop */}
                      {!isMobile && (
                        <button
                          onClick={() => setIsCollapsed((prev) => !prev)}
                          className="mr-2 p-2 rounded-md hover:bg-accent focus:outline-none text-white transition-colors relative overflow-hidden"
                          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                        >
                          <span className="sr-only">Toggle Sidebar</span>
                          <span className="block h-6 w-6 relative">
                            <Menu
                              className={`absolute inset-0 h-6 w-6 transition-all duration-200 ${isCollapsed ? 'opacity-100 scale-100' : 'opacity-0 scale-90 pointer-events-none'}`}
                            />
                            <ChevronDown
                              className={`absolute inset-0 h-6 w-6 rotate-90 transition-all duration-200 ${!isCollapsed ? 'opacity-100 scale-100' : 'opacity-0 scale-90 pointer-events-none'}`}
                            />
                          </span>
                        </button>
                      )}
                      {isMobile && (
                        <button onClick={() => setMobileSidebarOpen(true)} className="mr-2 p-2 rounded-md hover:bg-accent focus:outline-none">
                          <Menu className="h-6 w-6" />
                        </button>
                      )}
                      {/* Marquee effect on mobile, normal on desktop */}
                      <div className="relative max-w-[10rem] overflow-hidden sm:max-w-none sm:overflow-visible">
                        <span
                          className="inline-block whitespace-nowrap text-xl font-semibold text-white drop-shadow sm:hidden"
                          style={{
                            animation: 'marquee 8s linear infinite',
                            minWidth: '100%',
                          }}
                        >
                          GymFit: Gym Management System for Gym Amsterdam
                        </span>
                        <span className="hidden sm:inline text-xl font-semibold text-white drop-shadow">
                          GymFit: Gym Management System for Gym Amsterdam
                        </span>
                        <style>
                          {`
                            @keyframes marquee {
                              0% { transform: translateX(100%); }
                              100% { transform: translateX(-100%); }
                            }
                          `}
                        </style>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-4">
                      {/* Compact notification popover and avatar for mobile */}
                      {isMobile ? (
                        <>
                          <NotificationsPopover compact />
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button className="flex items-center rounded-full hover:bg-accent hover:text-accent-foreground p-1 transition-colors text-white">
                                <Avatar className="h-8 w-8">
                                  <AvatarImage src={user?.photoURL} />
                                  <AvatarFallback>
                                    {user?.name?.charAt(0) || user?.email?.charAt(0)}
                                  </AvatarFallback>
                                </Avatar>
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44">
                              {/* Show name and role in popover on mobile */}
                              <div className="px-3 py-2 border-b border-border mb-1">
                                <div className="font-medium text-sm text-foreground">{user?.name || user?.email}</div>
                                {user?.role && (
                                  <div className="text-xs text-muted-foreground capitalize">{user.role}</div>
                                )}
                              </div>
                              <DropdownMenuLabel>My Account</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => navigate('/profile')}>
                                Profile
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => navigate('/settings')}>
                                Settings
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={handleLogout}>
                                Log out
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </>
                      ) : (
                        <>
                          <NotificationsPopover className="text-white" />
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button className="flex items-center gap-2 rounded-full hover:bg-accent hover:text-accent-foreground p-2 transition-colors text-white">
                                <Avatar className="h-8 w-8">
                                  <AvatarImage src={user?.photoURL} />
                                  <AvatarFallback>
                                    {user?.name?.charAt(0) || user?.email?.charAt(0)}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="flex flex-col text-sm font-medium text-left text-white">
                                  {user?.name || user?.email}
                                  {user?.role && (
                                    <span className="text-xs text-white/80 leading-tight">{user.role}</span>
                                  )}
                                </span>
                                <ChevronDown className="h-4 w-4 text-white" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56">
                              <DropdownMenuLabel>My Account</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => navigate('/profile')}>
                                Profile
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => navigate('/settings')}>
                                Settings
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={handleLogout}>
                                Log out
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </>
                      )}
                    </div>
                  </div>
                </header>
                {/* Main Content Area */}
                <main className="flex-1 overflow-y-auto p-6">
                  <Outlet />
                </main>
              </div>
            </div>
          </InventoryProvider>
        </NotificationProvider>
      </ChatProvider>
    </ScheduleProvider>
  )
}

export default DashboardLayout
