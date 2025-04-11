"use client"

import { useState, useEffect, useRef } from "react"
import { useAuth } from "../../contexts/AuthContext"
import { useChat } from "../../contexts/ChatContext"
import { Send, User, Clock, CheckCheck, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { formatDistanceToNow } from "date-fns"
import axios from "axios"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

const OwnerChat = () => {
  const { user } = useAuth()
  const {
    conversations,
    activeConversation,
    messages,
    loading,
    setActiveConversation,
    fetchConversations,
    sendMessage,
    createConversation,
    setTyping,
    isUserTyping,
  } = useChat()

  const [messageText, setMessageText] = useState("")
  const [clients, setClients] = useState([])
  const [trainers, setTrainers] = useState([])
  const [allUsers, setAllUsers] = useState([])
  const [typingTimeout, setTypingTimeout] = useState(null)
  const [userFilter, setUserFilter] = useState("all")
  const messagesEndRef = useRef(null)
  const scrollAreaRef = useRef(null)

  useEffect(() => {
    fetchConversations()
    fetchUsers()
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const fetchUsers = async () => {
    try {
      const clientsResponse = await axios.get("http://localhost:3001/users?role=client")
      const trainersResponse = await axios.get("http://localhost:3001/users?role=trainer")
      const adminsResponse = await axios.get("http://localhost:3001/users?role=admin")

      setClients(clientsResponse.data)
      setTrainers(trainersResponse.data)
      setAllUsers([...clientsResponse.data, ...trainersResponse.data, ...adminsResponse.data])
    } catch (error) {
      console.error("Error fetching users:", error)
    }
  }

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" })
    }
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()

    if (!messageText.trim()) return

    const success = await sendMessage(messageText)

    if (success) {
      setMessageText("")
      setTyping(false)
    }
  }

  const handleStartConversation = async (userId) => {
    await createConversation(userId)
  }

  const handleInputChange = (e) => {
    setMessageText(e.target.value)

    // Handle typing indicator
    if (!activeConversation) return

    setTyping(true)

    // Clear previous timeout
    if (typingTimeout) {
      clearTimeout(typingTimeout)
    }

    // Set new timeout to stop typing indicator after 2 seconds of inactivity
    const timeout = setTimeout(() => {
      setTyping(false)
    }, 2000)

    setTypingTimeout(timeout)
  }

  const filteredConversations = () => {
    if (userFilter === "all") return conversations
    if (userFilter === "clients") {
      return conversations.filter((conv) => clients.some((client) => client.id === conv.otherParticipant.id))
    }
    if (userFilter === "trainers") {
      return conversations.filter((conv) => trainers.some((trainer) => trainer.id === conv.otherParticipant.id))
    }
    return conversations
  }

  const getFilteredUsers = () => {
    const conversationUserIds = conversations.map((conv) => conv.otherParticipant.id)

    let filteredUsers = allUsers.filter((user) => !conversationUserIds.includes(user.id) && user.id !== user.id)

    if (userFilter === "clients") {
      filteredUsers = filteredUsers.filter((user) => user.role === "client")
    } else if (userFilter === "trainers") {
      filteredUsers = filteredUsers.filter((user) => user.role === "trainer")
    }

    return filteredUsers
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Support Chat</h2>
        <p className="text-muted-foreground">Communicate with clients, trainers, and staff</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[calc(100vh-220px)] max-h-[calc(100vh-220px)]">
        <Card className="md:col-span-1 flex flex-col shadow-md border-primary/10 overflow-hidden">
          <CardHeader className="px-4 py-3 border-b">
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg">Conversations</CardTitle>
              <Select value={userFilter} onValueChange={setUserFilter}>
                <SelectTrigger className="w-[130px]">
                  <SelectValue placeholder="Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Users</SelectItem>
                  <SelectItem value="clients">Clients</SelectItem>
                  <SelectItem value="trainers">Trainers</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <CardDescription>Your active conversations</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 p-0 flex flex-col overflow-hidden">
            <ScrollArea className="h-[calc(100vh-450px)]">
              {filteredConversations().length > 0 ? (
                <div className="space-y-0.5 py-1">
                  {filteredConversations().map((conversation) => {
                    const isActive = activeConversation?.id === conversation.id
                    const hasUnread = messages.some(
                      (m) => m.conversationId === conversation.id && m.senderId !== user.id && !m.isRead,
                    )

                    return (
                      <div
                        key={conversation.id}
                        className={`flex items-center space-x-3 px-4 py-3 cursor-pointer transition-colors ${
                          isActive ? "bg-primary/10 hover:bg-primary/15" : "hover:bg-accent"
                        }`}
                        onClick={() => setActiveConversation(conversation)}
                      >
                        <div className="relative">
                          <Avatar className="h-10 w-10 border">
                            <AvatarImage
                              src={conversation.otherParticipant.avatar}
                              alt={conversation.otherParticipant.name}
                            />
                            <AvatarFallback>{conversation.otherParticipant.name.charAt(0)}</AvatarFallback>
                          </Avatar>
                          {hasUnread && (
                            <span className="absolute -top-1 -right-1 w-3 h-3 bg-primary rounded-full border-2 border-background"></span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-center">
                            <p className="font-medium truncate">{conversation.otherParticipant.name}</p>
                            {conversation.lastMessageTime && (
                              <p className="text-xs text-muted-foreground">
                                {formatDistanceToNow(new Date(conversation.lastMessageTime), { addSuffix: true })}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center">
                            <Badge variant="outline" className="text-xs mr-2 capitalize">
                              {conversation.otherParticipant.role}
                            </Badge>
                            <p className="text-xs text-muted-foreground truncate">
                              {conversation.lastMessage || "No messages yet"}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-20 p-4">
                  <p className="text-sm text-muted-foreground">No conversations yet</p>
                </div>
              )}
            </ScrollArea>

            <div className="p-4 border-t">
              <CardTitle className="text-sm mb-3">Start New Conversation</CardTitle>
              <div className="space-y-2">
                {getFilteredUsers()
                  .slice(0, 5)
                  .map((user) => (
                    <div
                      key={user.id}
                      className="flex items-center space-x-3 p-3 rounded-md border cursor-pointer hover:bg-accent transition-colors"
                      onClick={() => handleStartConversation(user.id)}
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={user.avatar} alt={user.name} />
                        <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{user.name}</p>
                        <Badge variant="outline" className="text-xs capitalize">
                          {user.role}
                        </Badge>
                      </div>
                      <Button size="sm" variant="ghost" className="h-8 w-8 p-0 rounded-full">
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}

                {getFilteredUsers().length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-2">No new users to chat with</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2 flex flex-col shadow-md border-primary/10 overflow-hidden">
          {activeConversation ? (
            <>
              <CardHeader className="border-b py-3 px-4 flex-shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Avatar className="h-10 w-10 border">
                      <AvatarImage
                        src={activeConversation?.otherParticipant?.avatar}
                        alt={activeConversation?.otherParticipant?.name}
                      />
                      <AvatarFallback>{activeConversation?.otherParticipant?.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-base">{activeConversation?.otherParticipant?.name}</CardTitle>
                      <CardDescription className="text-xs flex items-center">
                        <Badge variant="outline" className="text-xs px-2 py-0 h-5 capitalize">
                          {activeConversation?.otherParticipant?.role}
                        </Badge>
                        {isUserTyping && activeConversation && isUserTyping(activeConversation.id) && (
                          <span className="ml-2 text-xs flex items-center text-muted-foreground">
                            <Clock className="h-3 w-3 mr-1 animate-pulse" />
                            typing...
                          </span>
                        )}
                      </CardDescription>
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="flex-1 p-0 flex flex-col overflow-hidden">
                <ScrollArea className="flex-1 p-4 h-[calc(100vh-430px)] max-h-[calc(100vh-430px)]">
                  {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full">
                      <User className="h-12 w-12 text-muted-foreground mb-2 opacity-20" />
                      <p className="text-sm text-muted-foreground">No messages yet. Start the conversation!</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {messages
                        .filter((message) => message.conversationId === activeConversation?.id)
                        .map((message, index) => {
                          const isCurrentUser = message.senderId === user.id
                          const showAvatar = index === 0 || messages[index - 1]?.senderId !== message.senderId

                          return (
                            <div
                              key={message.id}
                              className={`flex items-end gap-2 ${isCurrentUser ? "justify-end" : "justify-start"}`}
                            >
                              {!isCurrentUser && showAvatar ? (
                                <Avatar className="h-8 w-8 mb-1">
                                  <AvatarImage
                                    src={activeConversation?.otherParticipant?.avatar}
                                    alt={activeConversation?.otherParticipant?.name}
                                  />
                                  <AvatarFallback>
                                    {activeConversation?.otherParticipant?.name?.charAt(0) || "?"}
                                  </AvatarFallback>
                                </Avatar>
                              ) : !isCurrentUser ? (
                                <div className="w-8" />
                              ) : null}

                              <div
                                className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                                  isCurrentUser
                                    ? "bg-primary text-primary-foreground rounded-tr-none"
                                    : "bg-accent rounded-tl-none"
                                }`}
                              >
                                <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
                                <div
                                  className={`flex items-center justify-end gap-1 mt-1 text-xs ${
                                    isCurrentUser ? "text-primary-foreground/70" : "text-muted-foreground"
                                  }`}
                                >
                                  <span>{formatDistanceToNow(new Date(message.timestamp), { addSuffix: true })}</span>
                                  {isCurrentUser &&
                                    (message.isRead ? (
                                      <CheckCheck className="h-3 w-3 ml-1" />
                                    ) : (
                                      <Check className="h-3 w-3 ml-1" />
                                    ))}
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      <div ref={messagesEndRef} />
                    </div>
                  )}
                </ScrollArea>

                <div className="p-4 border-t flex-shrink-0">
                  <form onSubmit={handleSendMessage} className="flex space-x-2">
                    <Input
                      value={messageText}
                      onChange={handleInputChange}
                      placeholder="Type your message..."
                      className="flex-1"
                    />
                    <Button type="submit" size="icon" disabled={!messageText.trim()}>
                      <Send className="h-4 w-4" />
                    </Button>
                  </form>
                </div>
              </CardContent>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full p-6">
              <div className="bg-primary/5 p-6 rounded-full mb-4">
                <User className="h-12 w-12 text-primary/40" />
              </div>
              <h3 className="text-xl font-medium mb-2">No Conversation Selected</h3>
              <p className="text-sm text-muted-foreground text-center max-w-md">
                Select an existing conversation or start a new one to provide support and communicate with your gym
                members and staff.
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

export default OwnerChat
