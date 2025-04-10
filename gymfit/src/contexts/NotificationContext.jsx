"use client"

import { createContext, useContext, useState, useEffect, useRef } from "react"
import axios from "axios"
import { toast } from "sonner"
import { useAuth } from "./AuthContext"

const NotificationContext = createContext()

export const useNotifications = () => useContext(NotificationContext)

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const pollingInterval = useRef(null)

  useEffect(() => {
    if (user) {
      fetchNotifications()

      // Set up polling for new notifications
      pollingInterval.current = setInterval(fetchNotifications, 10000) // Check every 10 seconds

      return () => clearInterval(pollingInterval.current)
    }
  }, [user])

  const fetchNotifications = async (silent = true) => {
    if (!user) return

    try {
      if (!silent) setLoading(true)

      const response = await axios.get(
        `http://localhost:3001/notifications?userId=${user.id}&_sort=createdAt&_order=desc`,
      )

      // Only update state if there are changes
      if (JSON.stringify(response.data) !== JSON.stringify(notifications)) {
        const previousUnreadCount = unreadCount
        const newNotifications = response.data
        const newUnreadCount = newNotifications.filter((notif) => !notif.isRead).length

        setNotifications(newNotifications)
        setUnreadCount(newUnreadCount)

        // If there are new unread notifications, show a toast
        if (newUnreadCount > previousUnreadCount && previousUnreadCount > 0) {
          const newUnreadNotifications = newNotifications.filter(
            (notif) => !notif.isRead && !notifications.some((n) => n.id === notif.id),
          )

          if (newUnreadNotifications.length > 0) {
            toast.info(
              `You have ${newUnreadNotifications.length} new notification${newUnreadNotifications.length > 1 ? "s" : ""}`,
            )
          }
        }
      }
    } catch (error) {
      console.error("Error fetching notifications:", error)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  const markAsRead = async (notificationId) => {
    try {
      await axios.patch(`http://localhost:3001/notifications/${notificationId}`, {
        isRead: true,
      })

      // Update local state
      setNotifications(notifications.map((notif) => (notif.id === notificationId ? { ...notif, isRead: true } : notif)))

      setUnreadCount((prev) => Math.max(0, prev - 1))
    } catch (error) {
      console.error("Error marking notification as read:", error)
      toast.error("Failed to update notification")
    }
  }

  const markAllAsRead = async () => {
    try {
      // Get all unread notifications
      const unreadNotifications = notifications.filter((notif) => !notif.isRead)

      // Update all unread notifications
      await Promise.all(
        unreadNotifications.map((notif) =>
          axios.patch(`http://localhost:3001/notifications/${notif.id}`, { isRead: true }),
        ),
      )

      // Update local state
      setNotifications(notifications.map((notif) => ({ ...notif, isRead: true })))

      setUnreadCount(0)
      toast.success("All notifications marked as read")
    } catch (error) {
      console.error("Error marking all notifications as read:", error)
      toast.error("Failed to update notifications")
    }
  }

  const createNotification = async (userId, type, message) => {
    try {
      await axios.post("http://localhost:3001/notifications", {
        userId,
        type,
        message,
        isRead: false,
        createdAt: new Date().toISOString(),
      })

      // If the notification is for the current user, refresh notifications
      if (userId === user.id) {
        fetchNotifications()
      }

      return true
    } catch (error) {
      console.error("Error creating notification:", error)
      return false
    }
  }

  const value = {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    createNotification,
  }

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}
