"use client"

import { createContext, useContext, useState, useEffect, useRef } from "react"
import axios from "axios"
import { useLiveUpdates } from "../hooks/use-live-updates"
import { useLocation } from "react-router-dom"
import { toast } from "sonner"
import { useAuth } from "./AuthContext"

const NotificationContext = createContext()

export const useNotifications = () => useContext(NotificationContext)

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState([])
  const unreadCount = notifications.filter((n) => !n.isRead).length
  const { pathname } = useLocation()
  const seenIds = useRef(null) // ids from the last poll; a ref, so the interval never reads stale state
  const [loading, setLoading] = useState(true)
  const pollingInterval = useRef(null)

  useEffect(() => {
    seenIds.current = null
    setNotifications([])
    if (!user) return

    fetchNotifications()
    pollingInterval.current = setInterval(fetchNotifications, 10000) // Check every 10 seconds
    return () => clearInterval(pollingInterval.current)
  }, [user?.id])

  const fetchNotifications = async () => {
    if (!user) return

    try {
      const response = await axios.get(
        `http://localhost:3001/notifications?userId=${user.id}&_sort=createdAt&_order=desc`,
      )
      const list = response.data

      if (seenIds.current) {
        const fresh = list.filter((n) => !n.isRead && !seenIds.current.has(n.id)).length
        if (fresh > 0) toast.info(`You have ${fresh} new notification${fresh > 1 ? "s" : ""}`)
      }
      seenIds.current = new Set(list.map((n) => n.id))

      setNotifications((prev) => (JSON.stringify(prev) === JSON.stringify(list) ? prev : list))
    } catch (error) {
      console.error("Error fetching notifications:", error)
    } finally {
      setLoading(false)
    }
  }

  // Opening the Schedule page clears a trainee's schedule badge
  useEffect(() => {
    if (pathname !== "/client/schedule") return
    const unread = notifications.filter((n) => !n.isRead && n.type.startsWith("session_"))
    if (unread.length === 0) return

    const ids = new Set(unread.map((n) => n.id))
    setNotifications((prev) => prev.map((n) => (ids.has(n.id) ? { ...n, isRead: true } : n)))
    Promise.all(
      unread.map((n) => axios.patch(`http://localhost:3001/notifications/${n.id}`, { isRead: true })),
    ).catch((error) => console.error("Error clearing badge:", error))
  }, [pathname, notifications])

  useLiveUpdates(() => fetchNotifications())

  const markAsRead = async (notificationId) => {
    try {
      await axios.patch(`http://localhost:3001/notifications/${notificationId}`, {
        isRead: true,
      })

      // Update local state
      setNotifications((prev) => prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n)))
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
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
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