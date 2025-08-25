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
import { useIsMobile } from "../../hooks/use-mobile"

//123
const ClientChat = () => {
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
    selectConversation,
    getConversationPreview,
  } = useChat()

  const [messageText, setMessageText] = useState("")
  const [trainers, setTrainers] = useState([])
  const messagesEndRef = useRef(null)
  const scrollAreaRef = useRef(null)
  const shouldAutoScrollRef = useRef(true)
  const isMobile = useIsMobile();

  useEffect(() => {
    fetchConversations()
    fetchTrainers()
  }, [])

  useEffect(() => {
    if (shouldAutoScrollRef.current) {
      scrollToBottom()
    }
  }, [messages])

  useEffect(() => {
    setMessageText("");
  }, [activeConversation]);

  const fetchTrainers = async () => {
    try {
      // Get all appointments for the current user (trainee)
      const appointmentsResponse = await axios.get(`http://localhost:3001/appointments?traineeId=${user.id}`);
      const appointments = appointmentsResponse.data;

      // Get unique trainer IDs from appointments
      const trainerIds = [...new Set(appointments.map(app => app.trainerId))];

      // Fetch only those trainers
      const trainerPromises = trainerIds.map(id =>
        axios.get(`http://localhost:3001/users/${id}`)
      );
      const trainersData = await Promise.all(trainerPromises);

      setTrainers(trainersData.map(res => res.data));
    } catch (error) {
      console.error("Error fetching trainers:", error);
    }
  };

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" })
    }
  }

  const handleScroll = () => {
    if (!scrollAreaRef.current) return
    const el = scrollAreaRef.current
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    shouldAutoScrollRef.current = distanceFromBottom < 80
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()

    if (!messageText.trim()) return

    const success = await sendMessage(messageText)

    if (success) {
      setMessageText("")
    }
  }

  const handleStartConversation = async (trainerId) => {
    await createConversation(trainerId)
  }

  const handleInputChange = (e) => {
    setMessageText(e.target.value)
  }

  return (
    <div className="space-y-4 sm:space-y-6 px-2 sm:px-0">
      <div className="flex flex-col space-y-1 sm:space-y-2">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Chat Support</h2>
        <p className="text-muted-foreground text-sm sm:text-base">Chat with trainers and staff</p>
      </div>

      {/* Mobile: Only show conversation list or chat area */}
      {isMobile ? (
        <div className="w-full">
          {/* Show conversation list if no active conversation */}
          {!activeConversation ? (
            <Card className="w-full flex flex-col overflow-hidden">
              <CardHeader className="px-2 py-2 border-b">
                <CardTitle className="text-base">Conversations</CardTitle>
                <CardDescription className="text-xs">Your active conversations</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 p-0 flex flex-col overflow-hidden">
                <ScrollArea className="h-[calc(100dvh-210px)]">
                  {conversations.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-20 p-4">
                      <p className="text-sm text-muted-foreground">No conversations yet</p>
                    </div>
                  ) : (
                    <div className="space-y-0.5 py-1">
                      {conversations.map((conversation) => {
                        const hasUnread = (conversation.unreadCount || 0) > 0;
                        const preview = getConversationPreview(conversation.id)
                        return (
                          <div
                            key={conversation.id}
                            className={`flex items-center space-x-3 px-4 py-3 cursor-pointer transition-colors hover:bg-accent`}
                            onClick={() => selectConversation(conversation)}
                          >
                            <div className="relative">
                              <Avatar className="h-10 w-10">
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
                                {preview.time && (
                                  <p className="text-xs text-muted-foreground">
                                    {formatDistanceToNow(new Date(preview.time), { addSuffix: true })}
                                  </p>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground truncate">
                                {preview.content || "No messages yet"}
                              </p>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </ScrollArea>
                <div className="p-2 border-t">
                  <CardTitle className="text-xs mb-2">Start New Conversation</CardTitle>
                  <div className="space-y-2">
                    {trainers
                      .filter((trainer) => !conversations.some((conv) => conv.otherParticipant.id === trainer.id))
                      .map((trainer) => (
                        <div
                          key={trainer.id}
                          className="flex items-center space-x-3 p-3 rounded-md border cursor-pointer hover:bg-accent transition-colors"
                          onClick={() => handleStartConversation(trainer.id)}
                        >
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={trainer.avatar} alt={trainer.name} />
                            <AvatarFallback>{trainer.name.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium">{trainer.name}</p>
                            <p className="text-xs text-muted-foreground">Trainer</p>
                          </div>
                          <Button size="sm" variant="ghost" className="h-8 w-8 p-0 rounded-full">
                            <Send className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    {trainers.filter((trainer) => !conversations.some((conv) => conv.otherParticipant.id === trainer.id)).length === 0 && (
                      <p className="text-xs text-muted-foreground text-center py-2">No new trainers to chat with</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            // Show chat area if a conversation is active
            <Card className="w-full flex flex-col overflow-hidden h-[calc(100dvh-120px)]">
                <CardHeader className="border-b py-3 px-6 flex-shrink-0">
                  <div className="flex items-center gap-2">
                    {/* Back button */}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setActiveConversation(null)}
                    >
                      <svg
                        width="20"
                        height="20"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 19l-7-7 7-7"
                        />
                      </svg>
                    </Button>

                    {/* Avatar */}
                    <Avatar className="h-10 w-10">
                      <AvatarImage
                        src={activeConversation?.otherParticipant?.avatar}
                        alt={activeConversation?.otherParticipant?.name}
                      />
                      <AvatarFallback>
                        {activeConversation?.otherParticipant?.name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>

                    {/* Name + Role */}
                    <div className="flex flex-col">
                      <CardTitle className="text-base leading-tight">
                        {activeConversation?.otherParticipant?.name}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        <Badge
                          variant="outline"
                          className="text-xs px-2 py-0 h-5 capitalize"
                        >
                          {activeConversation?.otherParticipant?.role}
                        </Badge>
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
              <CardContent className="flex-1 p-0 flex flex-col overflow-hidden">
                <ScrollArea ref={scrollAreaRef} onScroll={handleScroll} className="flex-1 p-2 h-full max-h-full">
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
                <div className="p-2 border-t flex-shrink-0">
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
            </Card>
          )}
        </div>
      ) : (
        // Desktop/tablet: show both columns
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 sm:gap-4 h-auto md:h-[calc(100vh-220px)] md:max-h-[calc(100vh-220px)]">
          {/* Conversation List */}
          <Card className="w-full md:col-span-1 flex flex-col overflow-hidden">
            <CardHeader className="px-2 sm:px-4 py-2 sm:py-3 border-b">
              <CardTitle className="text-base sm:text-lg">Conversations</CardTitle>
              <CardDescription className="text-xs sm:text-sm">Your active conversations</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 p-0 flex flex-col overflow-hidden">
              <ScrollArea className="h-[300px] md:h-[calc(100vh-450px)]">
                {conversations.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-20 p-4">
                    <p className="text-sm text-muted-foreground">No conversations yet</p>
                  </div>
                ) : (
                  <div className="space-y-0.5 py-1">
                    {conversations.map((conversation) => {
                      const isActive = activeConversation?.id === conversation.id
                      const preview = getConversationPreview(conversation.id)
                      const hasUnread = (conversation.unreadCount || 0) > 0;
                      return (
                        <div
                          key={conversation.id}
                          className={`flex items-center space-x-3 px-4 py-3 cursor-pointer transition-colors ${
                            isActive ? "bg-primary/10 hover:bg-primary/15" : "hover:bg-accent"
                          }`}
                          onClick={() => selectConversation(conversation)}
                        >
                          <div className="relative">
                            <Avatar className="h-10 w-10">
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
                              {preview.time && (
                                <p className="text-xs text-muted-foreground">
                                  {formatDistanceToNow(new Date(preview.time), { addSuffix: true })}
                                </p>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground truncate">
                              {preview.content || "No messages yet"}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </ScrollArea>
              <div className="p-2 sm:p-4 border-t">
                <CardTitle className="text-xs sm:text-sm mb-2 sm:mb-3">Start New Conversation</CardTitle>
                <div className="space-y-2">
                  {trainers
                    .filter((trainer) => !conversations.some((conv) => conv.otherParticipant.id === trainer.id))
                    .map((trainer) => (
                      <div
                        key={trainer.id}
                        className="flex items-center space-x-3 p-3 rounded-md border cursor-pointer hover:bg-accent transition-colors"
                        onClick={() => handleStartConversation(trainer.id)}
                      >
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={trainer.avatar} alt={trainer.name} />
                          <AvatarFallback>{trainer.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{trainer.name}</p>
                          <p className="text-xs text-muted-foreground">Trainer</p>
                        </div>
                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0 rounded-full">
                          <Send className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  {trainers.filter((trainer) => !conversations.some((conv) => conv.otherParticipant.id === trainer.id)).length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-2">No new trainers to chat with</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
          {/* Chat Area */}
          <Card className="w-full md:col-span-2 flex flex-col overflow-hidden">
            {activeConversation ? (
              <>
                <CardHeader className="border-b py-3 px-4 flex-shrink-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-10 w-10">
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
                        </CardDescription>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 p-0 flex flex-col overflow-hidden">
                   <ScrollArea ref={scrollAreaRef} onScroll={handleScroll} className="flex-1 p-4 h-[calc(100vh-430px)] max-h-[calc(100vh-430px)]">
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
                  <Send className="h-12 w-12 text-primary/40" />
                </div>
                <h3 className="text-xl font-medium mb-2">No Conversation Selected</h3>
                <p className="text-sm text-muted-foreground text-center max-w-md">
                  Select a conversation or send a chat to start
                </p>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}

export default ClientChat
