"use client"

import { createContext, useContext, useState, useEffect } from "react"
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

  useEffect(() => {
    if (user) {
      fetchConversations()
    }
  }, [user])

  useEffect(() => {
    if (activeConversation) {
      fetchMessages(activeConversation.id)
    }
  }, [activeConversation])

  const fetchConversations = async () => {
    try {
      setLoading(true)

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

      setConversations(conversationsWithDetails)

      // Set the first conversation as active if there's no active conversation
      if (conversationsWithDetails.length > 0 && !activeConversation) {
        setActiveConversation(conversationsWithDetails[0])
      }
    } catch (error) {
      console.error("Error fetching conversations:", error)
      toast.error("Failed to load conversations")
    } finally {
      setLoading(false)
    }
  }

  const fetchMessages = async (conversationId) => {
    try {
      setLoading(true)

      const response = await axios.get(
        `http://localhost:3001/messages?conversationId=${conversationId}&_sort=timestamp&_order=asc`,
      )
      setMessages(response.data)

      // Mark messages as read
      const unreadMessages = response.data.filter((message) => message.senderId !== user.id && !message.isRead)

      if (unreadMessages.length > 0) {
        await Promise.all(
          unreadMessages.map((message) =>
            axios.patch(`http://localhost:3001/messages/${message.id}`, { isRead: true }),
          ),
        )
      }
    } catch (error) {
      console.error("Error fetching messages:", error)
      toast.error("Failed to load messages")
    } finally {
      setLoading(false)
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

      // Update local messages state
      setMessages([...messages, response.data])

      // Update conversation's last message
      await axios.patch(`http://localhost:3001/conversations/${activeConversation.id}`, {
        lastMessage: content,
        lastMessageTime: new Date().toISOString(),
      })

      return true
    } catch (error) {
      console.error("Error sending message:", error)
      toast.error("Failed to send message")
      return false
    }
  }

  const createConversation = async (participantId) => {
    try {
      // Check if conversation already exists
      const existingConvCheck = await axios.get(
        `http://localhost:3001/conversations?participants_like=${user.id}&participants_like=${participantId}`,
      )

      if (existingConvCheck.data.length > 0) {
        setActiveConversation(existingConvCheck.data[0])
        return existingConvCheck.data[0].id
      }

      // Get participant details
      const participantResponse = await axios.get(`http://localhost:3001/users/${participantId}`)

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
        otherParticipant: {
          id: participantResponse.data.id,
          name: participantResponse.data.name,
          role: participantResponse.data.role,
          avatar: participantResponse.data.avatar,
        },
      }

      setConversations([...conversations, conversationWithDetails])
      setActiveConversation(conversationWithDetails)

      return response.data.id
    } catch (error) {
      console.error("Error creating conversation:", error)
      toast.error("Failed to create conversation")
      return null
    }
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
  }

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}
