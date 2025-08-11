"use client"

import { createContext, useContext, useState, useEffect, useRef } from "react"
import axios from "axios"
import { toast } from "sonner"
import { useAuth } from "./AuthContext"

const ChatContext = createContext()

export const useChat = () => useContext(ChatContext)

export const ChatProvider = ({ children }) => {
  const { user } = useAuth()
  const [conversations, setConversations] = useState([])
  const [activeConversation, setActiveConversation] = useState(null)
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)

  // Polling & state refs
  const pollingInterval = useRef(null)
  const didInit = useRef(false)
  const lastToastedMessageIdByConv = useRef({}) // Tracks last toasted message per conversation
  const toastSuppressRef = useRef({ id: null, until: 0 }) // Suppresses toast when opening conversation
  const lastToastedTimestampByConv = useRef({})
  const conversationsFetchSeq = useRef(0)
  const lastAppliedConversationsSeq = useRef(0)

  // Start polling when user logs in
  useEffect(() => {
  if (!user) return
  // Always fetch conversations, even outside chat page
  fetchConversations()

  pollingInterval.current = setInterval(() => {
    // Only fetch messages if you're actually viewing a chat
    if (activeConversation) {
      fetchMessages(activeConversation.id, true)
    }
    // But still fetch conversations to detect new messages globally
    fetchConversations(true)
  }, 1000) // 1 second polling

  return () => {
    clearInterval(pollingInterval.current)
  }
}, [user, activeConversation])

  // Reset polling when changing active conversation
  useEffect(() => {
    if (activeConversation) {
      fetchMessages(activeConversation.id)
      if (pollingInterval.current) clearInterval(pollingInterval.current)
      pollingInterval.current = setInterval(() => {
        if (activeConversation) {
          fetchMessages(activeConversation.id, true)
        }
        fetchConversations(true)
      }, 1000)
    }
    return () => {
      if (pollingInterval.current) clearInterval(pollingInterval.current)
    }
  }, [activeConversation])

  const fetchConversations = async (silent = false) => {
    if (!user) return
    try {
      if (!silent) setLoading(true)
      const mySeq = ++conversationsFetchSeq.current

      const response = await axios.get(
        `http://localhost:3001/conversations?participants_like=${user.id}`
      )

      // Build conversation details
      let conversationsWithDetails = (await Promise.all(
        response.data.map(async (conversation) => {
          if (!Array.isArray(conversation.participants) || !conversation.participants.includes(user.id)) return null

          // Find the "other" participant
          const otherParticipantId = conversation.participants.find((id) => id !== user.id)
          if (!otherParticipantId) return null
          const userResponse = await axios.get(`http://localhost:3001/users/${otherParticipantId}`)

          // Get latest message by timestamp and ID to avoid missing updates
          const [byTsRes, byIdRes] = await Promise.all([
            axios.get(`http://localhost:3001/messages?conversationId=${conversation.id}&_sort=timestamp&_order=desc&_limit=1`),
            axios.get(`http://localhost:3001/messages?conversationId=${conversation.id}&_sort=id&_order=desc&_limit=1`),
          ])
          const byTs = Array.isArray(byTsRes.data) ? byTsRes.data[0] : null
          const byId = Array.isArray(byIdRes.data) ? byIdRes.data[0] : null
          let latestMessage = byTs || byId
          if (byTs && byId) {
            const tsByTs = new Date(byTs.timestamp || 0).getTime()
            const tsById = new Date(byId.timestamp || 0).getTime()
            latestMessage = tsByTs >= tsById ? byTs : byId
          }

          // Get unread messages for this conversation
          const unreadRes = await axios.get(
            `http://localhost:3001/messages?conversationId=${conversation.id}&isRead=false`,
          )
          const incomingUnread = Array.isArray(unreadRes.data)
            ? unreadRes.data.filter((m) => m.senderId !== user.id)
            : []
          incomingUnread.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
          const unreadCount = incomingUnread.length

          const convObj = {
            ...conversation,
            lastMessageTime: latestMessage?.timestamp || conversation.createdAt,
            unreadCount,
            hasUnread: unreadCount > 0,
            __latestMessageId: latestMessage?.id,
            __incomingUnread: incomingUnread,
            otherParticipant: {
              id: userResponse.data.id,
              name: userResponse.data.name,
              role: userResponse.data.role,
              avatar: userResponse.data.avatar,
            },
          }

          // Update lastMessageTime on backend if it's newer
          const prevTs = new Date(conversation.lastMessageTime || conversation.createdAt || 0).getTime()
          const nextTs = new Date(convObj.lastMessageTime || 0).getTime()
          if (nextTs > prevTs) {
            try {
              await axios.patch(`http://localhost:3001/conversations/${conversation.id}`, {
                lastMessageTime: convObj.lastMessageTime,
              })
            } catch {}
          }
          return convObj
        })
      )).filter(Boolean)

      // Sort conversations by lastMessageTime
      conversationsWithDetails.sort((a, b) => {
        const aTime = a.lastMessageTime || a.createdAt || 0
        const bTime = b.lastMessageTime || b.createdAt || 0
        const diff = new Date(bTime) - new Date(aTime)
        if (diff !== 0) return diff
        return String(b.id).localeCompare(String(a.id))
      })

      if (mySeq < lastAppliedConversationsSeq.current) return

      // Show toast for new messages when NOT in the active conversation
     // Show toast for *each* new message when NOT in the active conversation
if (didInit.current) {
  conversationsWithDetails.forEach((newConv) => {
    const prevConv = conversations.find((c) => c.id === newConv.id)

    // If there are unread messages from someone else
    const incoming = Array.isArray(newConv.__incomingUnread) ? newConv.__incomingUnread : []
    incoming.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))

    const now = Date.now()
    const isSuppressed =
      toastSuppressRef.current.id === newConv.id &&
      now < toastSuppressRef.current.until

    if (!isSuppressed) {
      const lastTs = lastToastedTimestampByConv.current[newConv.id] || 0
      const newOnes = incoming.filter(
        (m) => new Date(m.timestamp).getTime() > lastTs
      )

      // Show toast for *each* truly new incoming message
      if (newOnes.length > 0) {
        newOnes.forEach((m) => {
          const fromName = newConv.otherParticipant?.name || 'Someone'
          toast.info(`New message from ${fromName}`)
          lastToastedMessageIdByConv.current[newConv.id] = m.id
          lastToastedTimestampByConv.current[newConv.id] = new Date(m.timestamp).getTime()
        })
      }
    }
  })
}


      setConversations(conversationsWithDetails)
      lastAppliedConversationsSeq.current = mySeq

      // Initialize last toasted timestamps
      if (!didInit.current) {
        conversationsWithDetails.forEach((c) => {
          const timeBaseline = new Date(c.lastMessageTime || c.createdAt || Date.now()).getTime()
          lastToastedTimestampByConv.current[c.id] = timeBaseline
          if (c.__latestMessageId) {
            lastToastedMessageIdByConv.current[c.id] = c.__latestMessageId
          }
        })
        didInit.current = true
      }
    } catch (error) {
      console.error("Error fetching conversations:", error)
      if (!silent) toast.error("Failed to load conversations")
    } finally {
      if (!silent) setLoading(false)
    }
  }

  const fetchMessages = async (conversationId, silent = false) => {
    try {
      if (!silent) setLoading(true)

      const response = await axios.get(
        `http://localhost:3001/messages?conversationId=${conversationId}&_sort=timestamp&_order=asc`,
      )

      const prevLastTs = messages[messages.length - 1]?.timestamp
      const newLastTs = response.data[response.data.length - 1]?.timestamp
      const isDifferent = messages.length !== response.data.length || prevLastTs !== newLastTs
      const isDowngrade = prevLastTs && newLastTs && new Date(newLastTs) < new Date(prevLastTs)

      if (isDifferent && !isDowngrade) {
        setMessages(response.data)

        // Mark unread messages as read immediately when viewing conversation
        const unreadMessages = response.data.filter((m) => m.senderId !== user.id && !m.isRead)
        if (unreadMessages.length > 0) {
          await Promise.all(
            unreadMessages.map((m) =>
              axios.patch(`http://localhost:3001/messages/${m.id}`, { isRead: true }),
            )
          )
        }

        // Update conversation list state
        const latestMessage = response.data[response.data.length - 1]
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversationId
              ? { ...c, lastMessageTime: latestMessage?.timestamp || c.lastMessageTime, unreadCount: 0, hasUnread: false }
              : c
          )
        )

        // Update backend lastMessageTime if needed
        try {
          const prevConv = conversations.find((c) => c.id === conversationId)
          const prevTs = new Date(prevConv?.lastMessageTime || prevConv?.createdAt || 0).getTime()
          const nextTs = new Date(latestMessage?.timestamp || 0).getTime()
          if (nextTs > prevTs) {
            await axios.patch(`http://localhost:3001/conversations/${conversationId}`, {
              lastMessageTime: latestMessage?.timestamp || new Date().toISOString(),
            })
          }
        } catch {}
        // Remove the "You have X new messages" toast when inside conversation
      }
    } catch (error) {
      console.error("Error fetching messages:", error)
      if (!silent) toast.error("Failed to load messages")
    } finally {
      if (!silent) setLoading(false)
    }
  }

  const sendMessage = async (content) => {
    if (!activeConversation) {
      toast.error("No active conversation")
      return false
    }
    try {
      const newMessage = {
        conversationId: activeConversation.id,
        senderId: user.id,
        content,
        isRead: false,
        timestamp: new Date().toISOString(),
      }
      const response = await axios.post("http://localhost:3001/messages", newMessage)
      setMessages((prev) => [...prev, response.data])

      await axios.patch(`http://localhost:3001/conversations/${activeConversation.id}`, {
        lastMessageTime: new Date().toISOString(),
      })

      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id ? { ...c, lastMessageTime: response.data.timestamp } : c
        )
      )

      fetchConversations(true)
      return true
    } catch (error) {
      console.error("Error sending message:", error)
      toast.error("Failed to send message")
      return false
    }
  }

  const createConversation = async (participantId) => {
    try {
      if (!user || !participantId) {
        toast.error("Missing user information")
        return null
      }
      const allConvs = await axios.get(`http://localhost:3001/conversations?participants_like=${user.id}`)
      const existingConv = allConvs.data.find(conv => {
        if (!Array.isArray(conv.participants) || conv.participants.length !== 2) return false
        return conv.participants.includes(user.id) && conv.participants.includes(participantId)
      })
      const participantResponse = await axios.get(`http://localhost:3001/users/${participantId}`)
      if (!participantResponse.data) {
        toast.error("User not found")
        return null
      }
      const participantDetails = {
        id: participantResponse.data.id,
        name: participantResponse.data.name,
        role: participantResponse.data.role,
        avatar: participantResponse.data.avatar,
      }
      if (existingConv) {
        const conversationWithDetails = { ...existingConv, otherParticipant: participantDetails }
        setActiveConversation(conversationWithDetails)
        fetchMessages(existingConv.id)
        return existingConv.id
      }
      const newConversation = {
        participants: [user.id, participantId],
        lastMessageTime: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      }
      const response = await axios.post("http://localhost:3001/conversations", newConversation)
      const conversationWithDetails = { ...response.data, otherParticipant: participantDetails }
      setConversations((prev) => [...prev, conversationWithDetails])
      setActiveConversation(conversationWithDetails)
      setMessages([])
      return response.data.id
    } catch (error) {
      console.error("Error creating conversation:", error)
      toast.error("Failed to create conversation")
      return null
    }
  }

  const selectConversation = (conversation) => {
    const latestConv = conversations.find(c => c.id === conversation.id) || conversation
    toastSuppressRef.current = { id: latestConv.id, until: Date.now() + 1500 } // Suppress for a short time
    setActiveConversation(latestConv)
    setConversations((prev) => prev.map((c) => c.id === latestConv.id ? { ...c, unreadCount: 0, hasUnread: false } : c))
    setMessages([])
    fetchMessages(latestConv.id)
  }

  const getConversationPreview = () => ({ content: "Tap to view message", time: null })

  return (
    <ChatContext.Provider
      value={{
        conversations,
        activeConversation,
        messages,
        loading,
        setActiveConversation,
        fetchConversations,
        fetchMessages,
        sendMessage,
        createConversation,
        selectConversation,
        getConversationPreview,
      }}
    >
      {children}
    </ChatContext.Provider>
  )
}
