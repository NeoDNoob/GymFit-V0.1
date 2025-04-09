"use client"

import { createContext, useContext, useState, useEffect } from "react"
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

  useEffect(() => {
    if (user) {
      fetchNotifications()

      // Set up polling for new notifications
      const interval = setInterval(fetchNotifications, 30000) // Check every 30 seconds

      return () => clearInterval(interval)
    }
  }, [user])

  const fetchNotifications = async () => {
    if (!user) return

    try {
      const response = await axios.get(
        `http://localhost:3001/notifications?userId=${user.id}&_sort=createdAt&_order=desc`,
      )

      setNotifications(response.data)
      setUnreadCount(response.data.filter((notif) => !notif.isRead).length)
    } catch (error) {
      console.error("Error fetching notifications:", error)
    } finally {
      setLoading(false)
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
