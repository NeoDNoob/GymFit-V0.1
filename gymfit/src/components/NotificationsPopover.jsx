"use client"

import React, { useState, useEffect, useRef } from "react"
import { Bell, Calendar, Clock, CheckCircle2, XCircle, AlertCircle, Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useNotifications } from "../contexts/NotificationContext"
import { formatDistanceToNow, format } from "date-fns"
import { cn } from "@/lib/utils"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"

const NotificationsPopover = ({ compact = false }) => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications()
  const [open, setOpen] = useState(false)
  const [animateCount, setAnimateCount] = useState(false)
  const popoverRef = useRef(null)

  // Sort notifications to show unread ones first, then by date
  const sortedNotifications = [...notifications].sort((a, b) => {
    if (a.isRead !== b.isRead) {
      return a.isRead ? 1 : -1
    }
    return new Date(b.createdAt) - new Date(a.createdAt)
  })

  useEffect(() => {
    // Animate the badge when new notifications arrive
    if (unreadCount > 0) {
      setAnimateCount(true)
      const timer = setTimeout(() => setAnimateCount(false), 1000)
      return () => clearTimeout(timer)
    }
  }, [unreadCount])

  // Handle click outside to close popover
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const handleNotificationClick = (notification) => {
    markAsRead(notification.id)
    setOpen(false) // Close popover when clicking a notification
    
    // Booking-related notification types
    const bookingTypes = [
      "new_appointment",
      "cancelled_appointment",
      "session_booked",
      "session_requested",
      "session_accepted",
      "session_declined",
      "session_cancelled",
      "session_declined_admin",
      "session_cancelled_admin"
    ];
    // Navigate based on notification type and user role
    switch (user.role) {
      case 'owner':
        if (bookingTypes.includes(notification.type)) {
          navigate("/owner/payments")
        } else if (["payment_received", "payment_due"].includes(notification.type)) {
          navigate("/owner/payments")
        } else {
          navigate("/owner/dashboard")
        }
        break

      case 'admin':
        if (bookingTypes.includes(notification.type)) {
          navigate("/admin/payments")
        } else if (["payment_received", "payment_due"].includes(notification.type)) {
          navigate("/admin/payments")
        } else {
          navigate("/admin/dashboard")
        }
        break

      case 'trainer':
      case 'trainor':
        switch (notification.type) {
          case "session_booked":
          case "session_requested":
          case "session_accepted":
          case "session_declined":
          case "session_cancelled":
            navigate(`/trainer/schedule`)
            break
          default:
            navigate("/trainer/dashboard")
        }
        break

      case 'trainee':
      case 'client':
        switch (notification.type) {
          case "session_booked":
          case "session_requested":
          case "session_accepted":
          case "session_declined":
          case "session_cancelled":
            navigate(`/client/schedule`)
            break
          default:
            navigate("/client/dashboard")
        }
        break

      default:
        navigate("/dashboard")
    }
  }

  const handleMarkAllAsRead = () => {
    markAllAsRead()
  }

  const getNotificationIcon = (type) => {
    switch (type) {
      case "session_requested":
        return <Calendar className="h-4 w-4 text-blue-500" />
      case "session_accepted":
        return <CheckCircle2 className="h-4 w-4 text-green-500" />
      case "session_declined":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "session_cancelled":
        return <AlertCircle className="h-4 w-4 text-orange-500" />
      case "payment_received":
        return <CheckCircle2 className="h-4 w-4 text-green-500" />
      case "payment_due":
        return <AlertCircle className="h-4 w-4 text-orange-500" />
      default:
        return <Info className="h-4 w-4 text-gray-500" />
    }
  }

  const getNotificationColor = (type) => {
    switch (type) {
      case "session_requested":
        return "bg-blue-50 border-blue-200"
      case "session_accepted":
        return "bg-green-50 border-green-200"
      case "session_declined":
        return "bg-red-50 border-red-200"
      case "session_cancelled":
        return "bg-orange-50 border-orange-200"
      case "payment_received":
        return "bg-green-50 border-green-200"
      case "payment_due":
        return "bg-orange-50 border-orange-200"
      default:
        return "bg-gray-50 border-gray-200"
    }
  }

  return (
    <div className="relative" ref={popoverRef}>
      <Button 
        variant="ghost" 
        size="icon" 
        className="relative hover:bg-primary/5 rounded-full text-white"
        onClick={() => setOpen(!open)}
      >
          <Bell className={compact ? "h-4 w-4 text-white" : "h-5 w-5 text-white"} />
          {unreadCount > 0 && (
            <Badge
              className={cn(
                "absolute -top-1 -right-1 flex items-center justify-center p-0 text-xs shadow-md",
                compact ? "h-4 w-4 text-[10px]" : "h-5 w-5",
                animateCount && "animate-pulse"
              )}
            >
              {unreadCount}
            </Badge>
          )}
        </Button>
      
      {open && (
        <div className={cn(
          "absolute right-0 top-full mt-2 rounded-md border bg-popover text-popover-foreground shadow-lg animate-in fade-in-0 zoom-in-95",
          compact ? "w-64" : "w-96"
        )}>
        <div className={cn(
          "flex items-center justify-between border-b",
          compact ? "p-2" : "p-4"
        )}>
          <div className="flex items-center gap-2">
            <Bell className={compact ? "h-4 w-4" : "h-5 w-5 text-primary"} />
            <h3 className={compact ? "font-medium text-sm" : "font-medium"}>Notifications</h3>
          </div>
          {unreadCount > 0 && (
            compact ? (
              <Button variant="ghost" size="icon" onClick={handleMarkAllAsRead} className="h-6 w-6 p-0">
                <CheckCircle2 className="h-4 w-4" />
                <span className="sr-only">Mark all as read</span>
              </Button>
            ) : (
              <Button variant="ghost" size="sm" onClick={handleMarkAllAsRead} className="text-xs h-8">
                Mark all as read
              </Button>
            )
          )}
        </div>

        <ScrollArea className={compact ? "h-[250px]" : "h-[400px]"}>
          {sortedNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 space-y-2">
              <Bell className="h-6 w-6 text-muted-foreground/50" />
              <p className="text-xs text-muted-foreground">No notifications</p>
            </div>
          ) : (
            <div className="divide-y">
              {sortedNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className={cn(
                      compact ? "p-2" : "p-4",
                      "transition-colors cursor-pointer border-l-4 hover:bg-muted/50",
                    getNotificationColor(notification.type),
                    !notification.isRead && "bg-primary/5"
                  )}
                    onClick={() => handleNotificationClick(notification)}
                >
                  <div className="flex gap-2">
                    <div className="mt-1">
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex justify-between items-start">
                        <p className={compact ? "text-xs font-medium" : "text-sm font-medium"}>{notification.message}</p>
                        {!notification.isRead && (
                          <Badge variant="secondary" className={cn("ml-2 badge-enhanced", compact ? "text-[10px] px-1 py-0.5" : "") }>
                            New
                          </Badge>
                        )}
                      </div>
                      <div className={cn("flex items-center gap-2 text-muted-foreground", compact ? "text-[10px]" : "text-xs") }>
                        <Clock className={compact ? "h-2.5 w-2.5" : "h-3 w-3"} />
                        <span>{formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}</span>
                        <span>•</span>
                        <span>{format(new Date(notification.createdAt), compact ? "MMM d, h:mm a" : "MMM d, yyyy h:mm a")}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
        </div>
      )}
    </div>
  )
}

export default NotificationsPopover