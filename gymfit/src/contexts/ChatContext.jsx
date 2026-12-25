"use client"

import { createContext, useContext, useState, useEffect, useRef } from "react"
import axios from "axios"
import { useLiveUpdates } from "../hooks/use-live-updates"
import { toast } from "sonner"
import { useAuth } from "./AuthContext"

const API = "http://localhost:3001"
const POLL_MS = 2000
const IMAGE_MARK = "\n[image]\n"

const ChatContext = createContext()
export const useChat = () => useContext(ChatContext)

// ids may be numbers or strings depending on json-server; always compare as strings
const sameId = (a, b) => String(a) === String(b)

// Includes `deleted` so a deletion shows up on the other person's screen at the next poll
const messageSig = (list) => list.map((m) => `${m.id}:${m.isRead}:${m.deleted ? 1 : 0}`).join(",")

const buildPreview = (content = "") => {
  if (content.includes(IMAGE_MARK)) {
    const text = content.split(IMAGE_MARK)[0].trim()
    return text ? `📷 ${text}` : "📷 Photo"
  }
  return content
}

export const ChatProvider = ({ children }) => {
  const { user } = useAuth()
  const [conversations, setConversationsState] = useState([])
  const [activeConversation, setActiveState] = useState(null)
  const [messages, setMessagesState] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)

  // Refs hold the latest values so the polling interval never reads stale state
  const conversationsRef = useRef([])
  const activeRef = useRef(null)
  const messagesRef = useRef([])
  const usersRef = useRef([])
  const usersFetchedAt = useRef(0)
  const convSignature = useRef("")
  const msgSignature = useRef("")
  const toastBaseline = useRef({})
  const didInit = useRef(false)
  const busy = useRef({ conv: false, msg: false })
  const fnsRef = useRef({})

  const setConversations = (list) => {
    conversationsRef.current = list
    setConversationsState(list)
  }

  const setMessages = (list) => {
    messagesRef.current = list
    msgSignature.current = messageSig(list)
    setMessagesState(list)
  }

  // ---------- Users directory (passwords stripped) ----------
  const loadUsers = async (force = false) => {
    const fresh = Date.now() - usersFetchedAt.current < 30000
    if (!force && usersRef.current.length && fresh) return usersRef.current
    const res = await axios.get(`${API}/users`)
    const list = res.data.map(({ password, ...rest }) => rest)
    usersRef.current = list
    usersFetchedAt.current = Date.now()
    setUsers(list)
    return list
  }

  // ---------- Conversations ----------
  const fetchConversations = async (silent = false) => {
    if (!user || busy.current.conv) return
    busy.current.conv = true
    try {
      if (!silent && !didInit.current) setLoading(true)

      const [allUsers, convRes, unreadRes] = await Promise.all([
        loadUsers(),
        axios.get(`${API}/conversations`),
        axios.get(`${API}/messages?isRead=false`),
      ])
      const userMap = new Map(allUsers.map((u) => [String(u.id), u]))

      const mine = convRes.data.filter(
        (c) => Array.isArray(c.participants) && c.participants.some((p) => sameId(p, user.id)),
      )
      const mineIds = new Set(mine.map((c) => String(c.id)))

      // Unread messages sent to me, grouped by conversation
      const unreadByConv = {}
      unreadRes.data
        .filter((m) => !sameId(m.senderId, user.id) && mineIds.has(String(m.conversationId)))
        .forEach((m) => {
          const key = String(m.conversationId)
          ;(unreadByConv[key] = unreadByConv[key] || []).push(m)
        })

      const isActiveConv = (id) => activeRef.current && sameId(activeRef.current.id, id)

      const list = mine
        .map((c) => {
          const otherId = c.participants.find((p) => !sameId(p, user.id))
          if (otherId === undefined) return null
          const other = userMap.get(String(otherId))
          const unread = isActiveConv(c.id) ? [] : unreadByConv[String(c.id)] || []
          return {
            ...c,
            lastMessageTime: c.lastMessageTime || c.createdAt,
            unreadCount: unread.length,
            hasUnread: unread.length > 0,
            otherParticipant: {
              id: otherId,
              name: other?.name || "Unknown user",
              role: other?.role || "",
              avatar: other?.avatar,
            },
          }
        })
        .filter(Boolean)
        .sort((a, b) => {
          const diff = new Date(b.lastMessageTime || 0) - new Date(a.lastMessageTime || 0)
          return diff !== 0 ? diff : String(b.id).localeCompare(String(a.id))
        })

      // Toast for each new incoming message in conversations that aren't open
      Object.entries(unreadByConv).forEach(([convId, msgs]) => {
        const sorted = [...msgs].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
        const baseline = toastBaseline.current[convId] || 0
        const fresh = sorted.filter((m) => new Date(m.timestamp).getTime() > baseline)
        if (fresh.length === 0) return
        toastBaseline.current[convId] = new Date(fresh[fresh.length - 1].timestamp).getTime()
        if (!didInit.current || isActiveConv(convId)) return
        if (user.settings?.chatToasts === false) return
        const conv = list.find((c) => String(c.id) === convId)
        const name = conv?.otherParticipant?.name || "Someone"
        if (fresh.length > 3) toast.info(`${fresh.length} new messages from ${name}`)
        else fresh.forEach(() => toast.info(`New message from ${name}`))
      })

      const sig = JSON.stringify(list)
      if (sig !== convSignature.current) {
        convSignature.current = sig
        setConversations(list)
      }
      didInit.current = true
    } catch (error) {
      console.error("Error fetching conversations:", error)
      if (!silent) toast.error("Failed to load conversations")
    } finally {
      busy.current.conv = false
      if (!silent) setLoading(false)
    }
  }

  // ---------- Messages ----------
  const fetchMessages = async (conversationId, silent = false) => {
    if (!user || busy.current.msg) return
    busy.current.msg = true
    try {
      // No _sort/_order params: newer json-server versions treat unknown params as
      // filters and return an empty list. Sort on the client instead.
      const res = await axios.get(`${API}/messages?conversationId=${conversationId}`)
      // The person may have switched conversations while the request was in flight
      if (!activeRef.current || !sameId(activeRef.current.id, conversationId)) return

      const data = [...res.data]
        .filter((m) => sameId(m.conversationId, conversationId))
        .sort((a, b) => new Date(a.timestamp || 0) - new Date(b.timestamp || 0))
      if (messageSig(data) !== msgSignature.current) setMessages(data)

      const unread = data.filter((m) => !sameId(m.senderId, user.id) && !m.isRead)
      if (unread.length > 0) {
        await Promise.all(
          unread.map((m) => axios.patch(`${API}/messages/${m.id}`, { isRead: true }).catch(() => {})),
        )
        fetchConversations(true)
      }
    } catch (error) {
      console.error("Error fetching messages:", error)
      if (!silent) toast.error("Failed to load messages")
    } finally {
      busy.current.msg = false
    }
  }

  // Keep the interval pointed at the newest closures
  fnsRef.current = { fetchConversations, fetchMessages }

  // ---------- Polling ----------
  useEffect(() => {
    if (!user) {
      // Logged out: clear everything
      activeRef.current = null
      didInit.current = false
      toastBaseline.current = {}
      convSignature.current = ""
      setActiveState(null)
      setConversations([])
      setMessages([])
      setUsers([])
      usersRef.current = []
      return
    }

    fnsRef.current.fetchConversations()
    const timer = setInterval(() => {
      fnsRef.current.fetchConversations(true)
      if (activeRef.current) fnsRef.current.fetchMessages(activeRef.current.id, true)
    }, POLL_MS)

    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  useLiveUpdates(() => {
    fnsRef.current.fetchConversations(true)
    if (activeRef.current) fnsRef.current.fetchMessages(activeRef.current.id, true)
  })

  // ---------- Actions ----------
  const setActiveConversation = (conversation) => {
    activeRef.current = conversation
    setActiveState(conversation)
    setMessages([])
    if (conversation) {
      busy.current.msg = false
      fetchMessages(conversation.id)
    }
  }

  const selectConversation = (conversation) => {
    const latest = conversationsRef.current.find((c) => sameId(c.id, conversation.id)) || conversation
    setConversations(
      conversationsRef.current.map((c) =>
        sameId(c.id, latest.id) ? { ...c, unreadCount: 0, hasUnread: false } : c,
      ),
    )
    convSignature.current = ""
    setActiveConversation(latest)
  }

  const sendMessage = async (content) => {
    const conversation = activeRef.current
    if (!conversation) {
      toast.error("No active conversation")
      return false
    }
    if (!content || !content.trim()) return false

    try {
      const now = new Date().toISOString()
      const res = await axios.post(`${API}/messages`, {
        conversationId: conversation.id,
        senderId: user.id,
        content,
        isRead: false,
        timestamp: now,
      })

      if (activeRef.current && sameId(activeRef.current.id, conversation.id)) {
        setMessages([...messagesRef.current, res.data])
      }

      // Best effort: failing to update the preview should not fail the send
      try {
        await axios.patch(`${API}/conversations/${conversation.id}`, {
          lastMessageTime: now,
          lastMessage: buildPreview(content),
          lastSenderId: user.id,
        })
      } catch (e) {
        console.error("Could not update conversation preview:", e)
      }

      fetchConversations(true)
      return true
    } catch (error) {
      console.error("Error sending message:", error)
      toast.error("Failed to send message")
      return false
    }
  }

  // Soft delete: keeps a "deleted" placeholder in the thread and wipes the content
  // (including any base64 image) from db.json. Only the sender can do this.
  const deleteMessage = async (messageId) => {
    const target = messagesRef.current.find((m) => sameId(m.id, messageId))
    if (!target) return false
    if (!sameId(target.senderId, user.id)) {
      toast.error("You can only delete your own messages")
      return false
    }
    if (target.deleted) return true

    try {
      // isRead: true so a deleted message never leaves a phantom unread badge
      const res = await axios.patch(`${API}/messages/${messageId}`, {
        deleted: true,
        deletedAt: new Date().toISOString(),
        content: "",
        isRead: true,
      })
      setMessages(messagesRef.current.map((m) => (sameId(m.id, messageId) ? res.data : m)))

      // If it was the latest message, fix the preview in the conversation list
      const latest = messagesRef.current[messagesRef.current.length - 1]
      if (latest && sameId(latest.id, messageId)) {
        try {
          await axios.patch(`${API}/conversations/${target.conversationId}`, { lastMessage: "Message deleted" })
        } catch (e) {
          console.error("Could not update conversation preview:", e)
        }
        fetchConversations(true)
      }
      toast.success("Message deleted")
      return true
    } catch (error) {
      console.error("Error deleting message:", error)
      toast.error("Failed to delete message")
      return false
    }
  }

  const createConversation = async (participantId) => {
    try {
      if (!user || participantId === undefined || participantId === null) {
        toast.error("Missing user information")
        return null
      }
      const directory = await loadUsers()
      const target = directory.find((u) => sameId(u.id, participantId))
      if (!target) {
        toast.error("User not found")
        return null
      }
      if (sameId(target.id, user.id)) return null

      const details = {
        id: target.id,
        name: target.name,
        role: target.role,
        avatar: target.avatar,
      }

      const all = await axios.get(`${API}/conversations`)
      const existing = all.data.find(
        (c) =>
          Array.isArray(c.participants) &&
          c.participants.length === 2 &&
          c.participants.some((p) => sameId(p, user.id)) &&
          c.participants.some((p) => sameId(p, target.id)),
      )

      if (existing) {
        const withDetails = { ...existing, otherParticipant: details }
        if (!conversationsRef.current.some((c) => sameId(c.id, existing.id))) {
          setConversations([withDetails, ...conversationsRef.current])
        }
        setActiveConversation(withDetails)
        return existing.id
      }

      const now = new Date().toISOString()
      const res = await axios.post(`${API}/conversations`, {
        participants: [user.id, target.id],
        lastMessageTime: now,
        createdAt: now,
      })
      const withDetails = {
        ...res.data,
        unreadCount: 0,
        hasUnread: false,
        otherParticipant: details,
      }
      setConversations([withDetails, ...conversationsRef.current])
      setActiveConversation(withDetails)
      return res.data.id
    } catch (error) {
      console.error("Error creating conversation:", error)
      toast.error("Failed to create conversation")
      return null
    }
  }

  // json-server cannot bulk-delete by query, so delete messages one by one
  const deleteConversation = async (conversationId) => {
    try {
      const res = await axios.get(`${API}/messages?conversationId=${conversationId}`)
      await Promise.all(res.data.map((m) => axios.delete(`${API}/messages/${m.id}`)))
      await axios.delete(`${API}/conversations/${conversationId}`)

      if (activeRef.current && sameId(activeRef.current.id, conversationId)) {
        setActiveConversation(null)
      }
      setConversations(conversationsRef.current.filter((c) => !sameId(c.id, conversationId)))
      toast.success("Conversation deleted")
      return true
    } catch (error) {
      console.error("Error deleting conversation:", error)
      toast.error("Failed to delete conversation")
      return false
    }
  }

  const getConversationPreview = (conversationOrId) => {
    const id = typeof conversationOrId === "object" ? conversationOrId?.id : conversationOrId
    const conv = conversationsRef.current.find((c) => sameId(c.id, id))
    if (!conv) return { content: "", time: null }
    const prefix = conv.lastSenderId !== undefined && sameId(conv.lastSenderId, user?.id) ? "You: " : ""
    return {
      content: conv.lastMessage ? `${prefix}${conv.lastMessage}` : "",
      time: conv.lastMessage ? conv.lastMessageTime : null,
    }
  }

  const totalUnread = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0)

  return (
    <ChatContext.Provider
      value={{
        conversations,
        activeConversation,
        messages,
        users,
        loading,
        totalUnread,
        setActiveConversation,
        fetchConversations,
        fetchMessages,
        sendMessage,
        deleteMessage,
        createConversation,
        selectConversation,
        deleteConversation,
        getConversationPreview,
      }}
    >
      {children}
    </ChatContext.Provider>
  )
}