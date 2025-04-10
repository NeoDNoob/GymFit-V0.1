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
  const [typingStatus, setTypingStatus] = useState({})
  const pollingInterval = useRef(null)

  useEffect(() => {
    if (user) {
      fetchConversations()

      // Set up polling for new messages and conversations
      pollingInterval.current = setInterval(() => {
        if (activeConversation) {
          fetchMessages(activeConversation.id, true)
        }
        fetchConversations(true)
      }, 3000) // Poll every 3 seconds
    }

    return () => {
      if (pollingInterval.current) {
        clearInterval(pollingInterval.current)
      }
    }
  }, [user])

  useEffect(() => {
    if (activeConversation) {
      fetchMessages(activeConversation.id)

      // Reset polling when conversation changes
      if (pollingInterval.current) {
        clearInterval(pollingInterval.current)
      }

      pollingInterval.current = setInterval(() => {
        if (activeConversation) {
          fetchMessages(activeConversation.id, true)
        }
        fetchConversations(true)
      }, 3000)
    }

    return () => {
      if (pollingInterval.current) {
        clearInterval(pollingInterval.current)
      }
    }
  }, [activeConversation])

  const fetchConversations = async (silent = false) => {
    if (!user) return

    try {
      if (!silent) setLoading(true)

      // Get conversations where the user is a participant
      const response = await axios.get(`http://localhost:3001/conversations?participants_like=${user.id}`)

      // For each conversation, get the other participant's details
      const conversationsWithDetails = await Promise.all(
        response.data.map(async (conversation) => {
          const otherParticipantId = conversation.participants.find((id) => id !== user.id)
          const userResponse = await axios.get(`http://localhost:3001/users/${otherParticipantId}`)

          return {
            ...conversation,
            otherParticipant: {
              id: userResponse.data.id,
              name: userResponse.data.name,
              role: userResponse.data.role,
              avatar: userResponse.data.avatar,
            },
          }
        }),
      )

      // Only update state if there are changes to avoid unnecessary re-renders
      if (JSON.stringify(conversationsWithDetails) !== JSON.stringify(conversations)) {
        setConversations(conversationsWithDetails)

        // Set the first conversation as active if there's no active conversation
        if (conversationsWithDetails.length > 0 && !activeConversation) {
          setActiveConversation(conversationsWithDetails[0])
        }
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

      // Only update if there are new messages
      if (JSON.stringify(response.data) !== JSON.stringify(messages)) {
        setMessages(response.data)

        // Mark messages as read
        const unreadMessages = response.data.filter((message) => message.senderId !== user.id && !message.isRead)

        if (unreadMessages.length > 0) {
          await Promise.all(
            unreadMessages.map((message) =>
              axios.patch(`http://localhost:3001/messages/${message.id}`, { isRead: true }),
            ),
          )

          // Show notification for new messages
          if (!silent && unreadMessages.length > 0) {
            toast.info(`You have ${unreadMessages.length} new message(s)`)
          }
        }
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

      // Update local messages state immediately for real-time feel
      setMessages((prev) => [...prev, response.data])

      // Update conversation's last message
      await axios.patch(`http://localhost:3001/conversations/${activeConversation.id}`, {
        lastMessage: content,
        lastMessageTime: new Date().toISOString(),
      })

      // Update conversations list to reflect the new message
      fetchConversations(true)

      return true
    } catch (error) {
      console.error("Error sending message:", error)
      toast.error("Failed to send message")
      return false
    }
  }

  // Fix the createConversation function to properly handle new conversations
  const createConversation = async (participantId) => {
    try {
      if (!user || !participantId) {
        toast.error("Missing user information")
        return null
      }

      // Check if conversation already exists
      const existingConvCheck = await axios.get(
        `http://localhost:3001/conversations?participants_like=${user.id}&participants_like=${participantId}`,
      )

      // Get participant details first to ensure we have them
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

      if (existingConvCheck.data.length > 0) {
        // Get the existing conversation
        const existingConv = existingConvCheck.data[0]

        // Create a complete conversation object with participant details
        const conversationWithDetails = {
          ...existingConv,
          otherParticipant: participantDetails,
        }

        setActiveConversation(conversationWithDetails)

        // Fetch messages for this conversation
        fetchMessages(existingConv.id)

        return existingConv.id
      }

      // Create new conversation
      const newConversation = {
        participants: [user.id, participantId],
        lastMessage: "",
        lastMessageTime: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      }

      const response = await axios.post("http://localhost:3001/conversations", newConversation)

      const conversationWithDetails = {
        ...response.data,
        otherParticipant: participantDetails,
      }

      // Update conversations list and set active conversation
      setConversations((prev) => [...prev, conversationWithDetails])
      setActiveConversation(conversationWithDetails)

      // Clear messages since this is a new conversation
      setMessages([])

      return response.data.id
    } catch (error) {
      console.error("Error creating conversation:", error)
      toast.error("Failed to create conversation")
      return null
    }
  }

  const setTyping = (isTyping) => {
    if (!activeConversation) return

    setTypingStatus((prev) => ({
      ...prev,
      [activeConversation.id]: isTyping,
    }))
  }

  const isUserTyping = (conversationId) => {
    return typingStatus[conversationId] || false
  }

  const value = {
    conversations,
    activeConversation,
    messages,
    loading,
    setActiveConversation,
    fetchConversations,
    fetchMessages,
    sendMessage,
    createConversation,
    setTyping,
    isUserTyping,
  }

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}
