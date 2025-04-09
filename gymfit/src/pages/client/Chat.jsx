"use client"

import { useState, useEffect, useRef } from "react"
import { useAuth } from "../../contexts/AuthContext"
import { useChat } from "../../contexts/ChatContext"
import { Send, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { formatDistanceToNow } from "date-fns"
import axios from "axios"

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
  } = useChat()

  const [messageText, setMessageText] = useState("")
  const [trainers, setTrainers] = useState([])
  const messagesEndRef = useRef(null)

  useEffect(() => {
    fetchConversations()
    fetchTrainers()
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const fetchTrainers = async () => {
    try {
      const response = await axios.get("http://localhost:3001/users?role=trainer")
      setTrainers(response.data)
    } catch (error) {
      console.error("Error fetching trainers:", error)
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Chat Support</h2>
        <p className="text-muted-foreground">Chat with trainers and staff</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[calc(100vh-220px)]">
        <Card className="md:col-span-1 flex flex-col">
          <CardHeader>
            <CardTitle>Conversations</CardTitle>
            <CardDescription>Your active conversations</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 p-0">
            <ScrollArea className="h-[calc(100vh-350px)]">
              {conversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-20 p-4">
                  <p className="text-sm text-muted-foreground">No conversations yet</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {conversations.map((conversation) => (
                    <div
                      key={conversation.id}
                      className={`flex items-center space-x-3 p-3 cursor-pointer hover:bg-accent ${
                        activeConversation?.id === conversation.id ? "bg-accent" : ""
                      }`}
                      onClick={() => setActiveConversation(conversation)}
                    >
                      <Avatar className="h-9 w-9">
                        <AvatarImage
                          src={conversation.otherParticipant.avatar}
                          alt={conversation.otherParticipant.name}
                        />
                        <AvatarFallback>{conversation.otherParticipant.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{conversation.otherParticipant.name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {conversation.lastMessage || "No messages yet"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>

            <div className="p-4 border-t">
              <CardTitle className="text-sm mb-2">Start New Conversation</CardTitle>
              <div className="space-y-2">
                {trainers
                  .filter((trainer) => !conversations.some((conv) => conv.otherParticipant.id === trainer.id))
                  .map((trainer) => (
                    <div
                      key={trainer.id}
                      className="flex items-center space-x-3 p-2 rounded-md border cursor-pointer hover:bg-accent"
                      onClick={() => handleStartConversation(trainer.id)}
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={trainer.avatar} alt={trainer.name} />
                        <AvatarFallback>{trainer.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <p className="text-sm">{trainer.name}</p>
                    </div>
                  ))}

                {trainers.filter((trainer) => !conversations.some((conv) => conv.otherParticipant.id === trainer.id))
                  .length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-2">No new trainers to chat with</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2 flex flex-col">
          {activeConversation ? (
            <>
              <CardHeader className="border-b py-3">
                <div className="flex items-center space-x-3">
                  <Avatar className="h-9 w-9">
                    <AvatarImage
                      src={activeConversation.otherParticipant.avatar}
                      alt={activeConversation.otherParticipant.name}
                    />
                    <AvatarFallback>{activeConversation.otherParticipant.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-base">{activeConversation.otherParticipant.name}</CardTitle>
                    <CardDescription className="text-xs capitalize">
                      {activeConversation.otherParticipant.role}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="flex-1 p-0 flex flex-col">
                <ScrollArea className="flex-1 p-4 h-[calc(100vh-430px)]">
                  {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full">
                      <User className="h-8 w-8 text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">No messages yet. Start the conversation!</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {messages.map((message) => {
                        const isCurrentUser = message.senderId === user.id

                        return (
                          <div key={message.id} className={`flex ${isCurrentUser ? "justify-end" : "justify-start"}`}>
                            <div
                              className={`max-w-[70%] rounded-lg p-3 ${
                                isCurrentUser ? "bg-primary text-primary-foreground" : "bg-accent"
                              }`}
                            >
                              <p className="text-sm">{message.content}</p>
                              <p
                                className={`text-xs mt-1 ${
                                  isCurrentUser ? "text-primary-foreground/70" : "text-muted-foreground"
                                }`}
                              >
                                {formatDistanceToNow(new Date(message.timestamp), { addSuffix: true })}
                              </p>
                            </div>
                          </div>
                        )
                      })}
                      <div ref={messagesEndRef} />
                    </div>
                  )}
                </ScrollArea>

                <div className="p-4 border-t">
                  <form onSubmit={handleSendMessage} className="flex space-x-2">
                    <Input
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      placeholder="Type your message..."
                      className="flex-1"
                    />
                    <Button type="submit" size="icon">
                      <Send className="h-4 w-4" />
                    </Button>
                  </form>
                </div>
              </CardContent>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full p-6">
              <User className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Conversation Selected</h3>
              <p className="text-sm text-muted-foreground text-center">
                Select an existing conversation or start a new one with a trainer.
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

export default ClientChat
