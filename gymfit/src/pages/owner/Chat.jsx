
"use client"

import { useState, useEffect, useRef } from "react"
import { useAuth } from "../../contexts/AuthContext"
import { useChat } from "../../contexts/ChatContext"
import { Send, User, Clock, CheckCheck, Check, Paperclip, Trash2, Archive, Circle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { formatDistanceToNow } from "date-fns"
import axios from "axios"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useIsMobile } from "../../hooks/use-mobile"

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
    selectConversation,
    setTyping,
    isUserTyping,
    getConversationPreview,
  } = useChat()

  const [messageText, setMessageText] = useState("")
  const [clients, setClients] = useState([])
  const [trainers, setTrainers] = useState([])
  const [allUsers, setAllUsers] = useState([])
  const [typingTimeout, setTypingTimeout] = useState(null)
  const [userFilter, setUserFilter] = useState("all")
  const messagesEndRef = useRef(null)
  const scrollAreaRef = useRef(null)
  const shouldAutoScrollRef = useRef(true)
  const isMobile = useIsMobile();
  const [searchTerm, setSearchTerm] = useState("");
  const [file, setFile] = useState(null);

  useEffect(() => {
    fetchConversations()
    fetchUsers()
  }, [])

  useEffect(() => {
    if (shouldAutoScrollRef.current) {
      scrollToBottom()
    }
  }, [messages])

  const fetchUsers = async () => {
    try {
      const usersResponse = await axios.get("http://localhost:3001/users");
      setAllUsers(usersResponse.data.filter(u => u.id !== user.id));
    } catch (error) {
      console.error("Error fetching users:", error)
    }
  }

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
    e.preventDefault();
    if (!messageText.trim() && !file) return;
    let content = messageText;
    if (file) {
      content += `\n[image]\n` + file;
    }
    const success = await sendMessage(content);
    if (success) {
      setMessageText("");
      setFile(null);
      setTyping && setTyping(false);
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

  const getOnlineStatus = (userId) => {
    return userId % 2 === 0; // even IDs online, odd offline (mock)
  };

  const filteredConversations = () => {
    let convs = conversations;
    if (userFilter === "clients") {
      convs = convs.filter((conv) => clients.some((client) => client.id === conv.otherParticipant.id));
    } else if (userFilter === "trainers") {
      convs = convs.filter((conv) => trainers.some((trainer) => trainer.id === conv.otherParticipant.id));
    }
    if (!searchTerm) return convs;
    return convs.filter(
      (conv) =>
        conv.otherParticipant.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (conv.lastMessage && conv.lastMessage.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  };

  const getFilteredUsers = () => {
    const conversationUserIds = conversations.map((conv) => conv.otherParticipant.id)
    let filteredUsers = allUsers.filter((u) => !conversationUserIds.includes(u.id))
    if (userFilter === "clients") {
      filteredUsers = filteredUsers.filter((user) => user.role === "trainee")
    } else if (userFilter === "trainers") {
      filteredUsers = filteredUsers.filter((user) => user.role === "trainor")
    }
    return filteredUsers
  }

  const handleArchiveConversation = async (convId) => {
    // For demo, just filter out (in real app, set archived flag)
    setConversations((prev) => prev.filter((c) => c.id !== convId));
  };

  const handleDeleteConversation = async (convId) => {
    // Remove conversation and its messages
    await axios.delete(`http://localhost:3001/conversations/${convId}`);
    await axios.delete(`http://localhost:3001/messages?conversationId=${convId}`);
    setConversations((prev) => prev.filter((c) => c.id !== convId));
    if (activeConversation && activeConversation.id === convId) setActiveConversation(null);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setFile(ev.target.result); // base64 string
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Support Chat</h2>
        <p className="text-muted-foreground">Communicate with clients, trainers, and staff</p>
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
                <div className="p-2 border-b flex gap-2 items-center">
                  <Input
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    placeholder="Search..."
                    className="text-sm h-8"
                  />
                </div>
                <ScrollArea className="h-[calc(100dvh-210px)]">
                  {filteredConversations().length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-20 p-4">
                      <p className="text-sm text-muted-foreground">No conversations yet</p>
                    </div>
                  ) : (
                    <div className="space-y-0.5 py-1">
            {filteredConversations().map((conversation) => {
              const hasUnread = (conversation.unreadCount || 0) > 0;
              const preview = getConversationPreview(conversation.id)
              return (
                          <div
                            key={conversation.id}
                            className={`flex items-center space-x-3 px-4 py-3 cursor-pointer transition-colors hover:bg-accent`}
                  onClick={() => selectConversation(conversation)}
                          >
                            <div className="relative">
                              <Avatar className="h-10 w-10 border">
                                <AvatarImage
                                  src={conversation.otherParticipant.avatar}
                                  alt={conversation.otherParticipant.name}
                                />
                                <AvatarFallback>{conversation.otherParticipant.name.charAt(0)}</AvatarFallback>
                              </Avatar>
                              <Circle className={`absolute -bottom-1 -right-1 w-3 h-3 ${getOnlineStatus(conversation.otherParticipant.id) ? 'text-green-500' : 'text-gray-400'}`} fill={getOnlineStatus(conversation.otherParticipant.id) ? '#22c55e' : '#a3a3a3'} />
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
                              <div className="flex items-center">
                                <Badge variant="outline" className="text-xs mr-2 capitalize">
                                  {conversation.otherParticipant.role}
                                </Badge>
                    <p className="text-xs text-muted-foreground truncate">
                      {preview.content || "No messages yet"}
                    </p>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Button size="icon" variant="ghost" className="ml-1" onClick={e => { e.stopPropagation(); handleArchiveConversation(conversation.id); }}><Archive className="h-4 w-4" /></Button>
                              <Button size="icon" variant="ghost" className="ml-1" onClick={e => { e.stopPropagation(); handleDeleteConversation(conversation.id); }}><Trash2 className="h-4 w-4" /></Button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </ScrollArea>
                <div className="p-2 border-t">
                  <CardTitle className="text-xs mb-2">Start New Conversation</CardTitle>
                  <ScrollArea className="max-h-[250px] overflow-y-auto">
                  <div className="space-y-2">
                    {getFilteredUsers()
                        .slice(0, 100) // optional: limit for performance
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
                                {user.role === "trainee" ? "Trainee" : user.role === "trainor" ? "Trainor" : user.role}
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
                  </ScrollArea>
                </div>
              </CardContent>
            </Card>
          ) : (
            // Show chat area if a conversation is active
            <Card className="w-full flex flex-col overflow-hidden h-[calc(100dvh-120px)]">
              <CardHeader className="border-b py-3 px-4 flex-shrink-0 flex items-center gap-2">
                {/* Back button for mobile */}
                <Button variant="ghost" size="icon" className="mr-2" onClick={() => setActiveConversation(null)}>
                  <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                </Button>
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
              </CardHeader>
              <CardContent className="flex-1 p-0 flex flex-col overflow-hidden">
                <ScrollArea ref={scrollAreaRef} onScroll={handleScroll} className="flex-1 p-2 h-full max-h-full">
                  {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full">
                      <Send className="h-12 w-12 text-primary/40 mb-2" />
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
                                {message.content.split("\n[image]\n").map((part, i) =>
                                  i === 0 ? (
                                    <p key={i} className="text-sm whitespace-pre-wrap break-words">{part}</p>
                                  ) : (
                                    <img key={i} src={part} alt="attachment" className="max-w-[200px] rounded mt-2" />
                                  )
                                )}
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
                    <label className="flex items-center cursor-pointer">
                      <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                      <Paperclip className="h-5 w-5 text-muted-foreground" />
                    </label>
                    <Button type="submit" size="icon" disabled={!messageText.trim() && !file}>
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[calc(100vh-220px)] max-h-[calc(100vh-220px)]">
          {/* Conversation List */}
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
                    <SelectItem value="clients">Trainees</SelectItem>
                    <SelectItem value="trainers">Trainors</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <CardDescription>Your active conversations</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 p-0 flex flex-col overflow-hidden">
              <div className="p-2 border-b flex gap-2 items-center">
                <Input
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="Search..."
                  className="text-sm h-8"
                />
              </div>
              <ScrollArea className="h-[calc(100vh-450px)]">
                {filteredConversations().length > 0 ? (
                  <div className="space-y-0.5 py-1">
                    {filteredConversations().map((conversation) => {
                      const isActive = activeConversation?.id === conversation.id
                      const hasUnread = (conversation.unreadCount || 0) > 0;
                      const preview = getConversationPreview(conversation.id)
                      return (
                        <div
                          key={conversation.id}
                          className={`flex items-center space-x-3 px-4 py-3 cursor-pointer transition-colors ${
                            isActive ? "bg-primary/10 hover:bg-primary/15" : "hover:bg-accent"
                          }`}
                          onClick={() => selectConversation(conversation)}
                        >
                          <div className="relative">
                            <Avatar className="h-10 w-10 border">
                              <AvatarImage
                                src={conversation.otherParticipant.avatar}
                                alt={conversation.otherParticipant.name}
                              />
                              <AvatarFallback>{conversation.otherParticipant.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <Circle className={`absolute -bottom-1 -right-1 w-3 h-3 ${getOnlineStatus(conversation.otherParticipant.id) ? 'text-green-500' : 'text-gray-400'}`} fill={getOnlineStatus(conversation.otherParticipant.id) ? '#22c55e' : '#a3a3a3'} />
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
                            <div className="flex items-center">
                              <Badge variant="outline" className="text-xs mr-2 capitalize">
                                {conversation.otherParticipant.role}
                              </Badge>
                              <p className="text-xs text-muted-foreground truncate">
                                {preview.content || "No messages yet"}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Button size="icon" variant="ghost" className="ml-1" onClick={e => { e.stopPropagation(); handleArchiveConversation(conversation.id); }}><Archive className="h-4 w-4" /></Button>
                            <Button size="icon" variant="ghost" className="ml-1" onClick={e => { e.stopPropagation(); handleDeleteConversation(conversation.id); }}><Trash2 className="h-4 w-4" /></Button>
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
                <ScrollArea className="max-h-[250px] overflow-y-auto">
                <div className="space-y-2">
                  {getFilteredUsers()
                      .slice(0, 100) // optional: limit for performance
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
                              {user.role === "trainee" ? "Trainee" : user.role === "trainor" ? "Trainor" : user.role}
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
                </ScrollArea>
              </div>
            </CardContent>
          </Card>
          {/* Chat Area */}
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
                        </CardDescription>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 p-0 flex flex-col overflow-hidden">
                  <ScrollArea ref={scrollAreaRef} onScroll={handleScroll} className="flex-1 p-4 h-[calc(100vh-430px)] max-h-[calc(100vh-430px)]">
                    {messages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full">
                        <Send className="h-12 w-12 text-primary/40 mb-2" />
                        <p className="text-sm text-muted-foreground">Select a conversation or send a chat to start</p>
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
                                  {message.content.split("\n[image]\n").map((part, i) =>
                                    i === 0 ? (
                                      <p key={i} className="text-sm whitespace-pre-wrap break-words">{part}</p>
                                    ) : (
                                      <img key={i} src={part} alt="attachment" className="max-w-[200px] rounded mt-2" />
                                    )
                                  )}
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
                      <label className="flex items-center cursor-pointer">
                        <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                        <Paperclip className="h-5 w-5 text-muted-foreground" />
                      </label>
                      <Button type="submit" size="icon" disabled={!messageText.trim() && !file}>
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

export default OwnerChat
