"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import { useLocation } from "react-router-dom"
import { Send, Paperclip, Trash2, X, ChevronLeft, MessageSquare, Check, CheckCheck } from "lucide-react"
import { toast } from "sonner"
import { format, formatDistanceToNow } from "date-fns"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useAuth } from "../../contexts/AuthContext"
import { useChat } from "../../contexts/ChatContext"
import { useIsMobile } from "../../hooks/use-mobile"

const IMAGE_MARK = "\n[image]\n"
const MAX_IMAGE_BYTES = 2 * 1024 * 1024

const roleGroup = (role) => {
  switch ((role || "").toLowerCase()) {
    case "trainee":
    case "client":
      return "trainee"
    case "trainer":
    case "trainor":
      return "trainer"
    case "admin":
    case "owner":
      return "staff"
    default:
      return "other"
  }
}

const roleLabel = (role) => {
  switch ((role || "").toLowerCase()) {
    case "trainee":
    case "client":
      return "Trainee"
    case "trainer":
    case "trainor":
      return "Trainer"
    case "admin":
      return "Admin"
    case "owner":
      return "Owner"
    default:
      return role || "User"
  }
}

const sameId = (a, b) => String(a) === String(b)

const UserAvatar = ({ person, className = "h-10 w-10" }) => (
  <Avatar className={className}>
    <AvatarImage src={person?.avatar} alt={person?.name} />
    <AvatarFallback>{person?.name?.charAt(0) || "?"}</AvatarFallback>
  </Avatar>
)

const Chat = () => {
  const { user } = useAuth()
  const {
    conversations,
    activeConversation,
    messages,
    users,
    setActiveConversation,
    fetchConversations,
    sendMessage,
    deleteMessage,
    createConversation,
    selectConversation,
    deleteConversation,
    getConversationPreview,
  } = useChat()

  const isMobile = useIsMobile()
  const location = useLocation()

  const [messageText, setMessageText] = useState("")
  const [attachment, setAttachment] = useState(null)
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState("all")
  const [sending, setSending] = useState(false)

  const scrollRef = useRef(null)
  const stickToBottom = useRef(true)
  const fileInputRef = useRef(null)
  const handledTarget = useRef(null)

  const canDelete = user?.role === "admin" || user?.role === "owner"

  useEffect(() => {
    fetchConversations()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Deep link: /trainer/chat?traineeId=123 or ?userId=123 opens (or creates) that conversation
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const target = params.get("userId") || params.get("traineeId")
    if (!target || users.length === 0 || handledTarget.current === target) return
    if (!users.some((u) => sameId(u.id, target))) return
    handledTarget.current = target
    createConversation(target)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search, users])

  // Reset composer and jump to the newest message when switching conversations
  useEffect(() => {
    setMessageText("")
    setAttachment(null)
    stickToBottom.current = true
  }, [activeConversation?.id])

  useEffect(() => {
    const el = scrollRef.current
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight
  }, [messages, activeConversation?.id])

  const handleScroll = () => {
    const el = scrollRef.current
    if (!el) return
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
  }

  const matchesFilters = (name, role) => {
    if (roleFilter !== "all" && roleGroup(role) !== roleFilter) return false
    if (!search.trim()) return true
    const q = search.trim().toLowerCase()
    return (name || "").toLowerCase().includes(q) || roleLabel(role).toLowerCase().includes(q)
  }

  const filteredConversations = useMemo(
    () => conversations.filter((c) => matchesFilters(c.otherParticipant.name, c.otherParticipant.role)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [conversations, search, roleFilter],
  )

  const availableContacts = useMemo(() => {
    const talkingTo = new Set(conversations.map((c) => String(c.otherParticipant.id)))
    return users
      .filter((u) => !sameId(u.id, user?.id))
      .filter((u) => !talkingTo.has(String(u.id)))
      .filter((u) => matchesFilters(u.name, u.role))
      .slice(0, 100)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [users, conversations, user?.id, search, roleFilter])

  const handleSend = async (e) => {
    e.preventDefault()
    const text = messageText.trim()
    if ((!text && !attachment) || sending) return

    setSending(true)
    const content = attachment ? `${text}${IMAGE_MARK}${attachment}` : text
    const ok = await sendMessage(content)
    if (ok) {
      setMessageText("")
      setAttachment(null)
      stickToBottom.current = true
    }
    setSending(false)
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast.error("Only images can be attached")
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image must be smaller than 2 MB")
      return
    }
    const reader = new FileReader()
    reader.onload = (ev) => setAttachment(ev.target.result)
    reader.readAsDataURL(file)
  }

  const handleDeleteMessage = async (message) => {
    if (!window.confirm("Delete this message for everyone? This can't be undone.")) return
    await deleteMessage(message.id)
  }

  const handleDelete = async () => {
    if (!activeConversation) return
    if (!window.confirm("Delete this conversation and all of its messages for both people?")) return
    await deleteConversation(activeConversation.id)
  }

  const renderContent = (content) =>
    (content || "").split(IMAGE_MARK).map((part, i) =>
      i === 0 ? (
        part && (
          <p key={i} className="text-sm whitespace-pre-wrap break-words">
            {part}
          </p>
        )
      ) : (
        <img key={i} src={part} alt="attachment" className="mt-2 max-w-[220px] rounded" />
      ),
    )

  // ---------- Left column ----------
  const listPanel = (
    <Card className="flex h-full min-h-0 flex-col overflow-hidden md:col-span-1">
      <CardHeader className="space-y-2 border-b px-4 py-3">
        <div>
          <CardTitle className="text-lg">Messages</CardTitle>
          <CardDescription>Talk to anyone at the gym</CardDescription>
        </div>
        <div className="flex gap-2">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search people..."
            className="h-9 flex-1 text-sm"
          />
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="h-9 w-[110px] text-sm">
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Everyone</SelectItem>
              <SelectItem value="trainee">Trainees</SelectItem>
              <SelectItem value="trainer">Trainers</SelectItem>
              <SelectItem value="staff">Staff</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent className="min-h-0 flex-1 overflow-y-auto p-0">
        <p className="px-4 pb-1 pt-3 text-xs font-medium text-muted-foreground">Conversations</p>
        {filteredConversations.length === 0 ? (
          <p className="px-4 py-4 text-sm text-muted-foreground">
            {conversations.length === 0 ? "No conversations yet. Pick someone below to start." : "No matches."}
          </p>
        ) : (
          filteredConversations.map((conversation) => {
            const isActive = activeConversation && sameId(activeConversation.id, conversation.id)
            const preview = getConversationPreview(conversation.id)
            return (
              <div
                key={conversation.id}
                onClick={() => selectConversation(conversation)}
                className={`flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors ${
                  isActive ? "bg-primary/10 hover:bg-primary/15" : "hover:bg-accent"
                }`}
              >
                <div className="relative">
                  <UserAvatar person={conversation.otherParticipant} />
                  {conversation.hasUnread && (
                    <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-background bg-primary" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className={`truncate ${conversation.hasUnread ? "font-semibold" : "font-medium"}`}>
                      {conversation.otherParticipant.name}
                    </p>
                    {preview.time && (
                      <p className="shrink-0 text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(preview.time), { addSuffix: false })}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="shrink-0 px-1.5 py-0 text-[10px]">
                      {roleLabel(conversation.otherParticipant.role)}
                    </Badge>
                    <p className="truncate text-xs text-muted-foreground">{preview.content || "No messages yet"}</p>
                  </div>
                </div>
                {conversation.unreadCount > 0 && (
                  <Badge className="h-5 min-w-5 justify-center px-1.5 text-xs">{conversation.unreadCount}</Badge>
                )}
              </div>
            )
          })
        )}

        <p className="border-t px-4 pb-1 pt-3 text-xs font-medium text-muted-foreground">Start a conversation</p>
        {availableContacts.length === 0 ? (
          <p className="px-4 py-4 text-sm text-muted-foreground">No one else to message.</p>
        ) : (
          availableContacts.map((person) => (
            <div
              key={person.id}
              onClick={() => createConversation(person.id)}
              className="flex cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors hover:bg-accent"
            >
              <UserAvatar person={person} className="h-8 w-8" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{person.name}</p>
                <p className="text-xs text-muted-foreground">{roleLabel(person.role)}</p>
              </div>
              <Send className="h-4 w-4 text-muted-foreground" />
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )

  // ---------- Right column ----------
  const chatPanel = (
    <Card className="flex h-full min-h-0 flex-col overflow-hidden md:col-span-2">
      {activeConversation ? (
        <>
          <CardHeader className="flex-shrink-0 border-b px-4 py-3">
            <div className="flex items-center gap-3">
              {isMobile && (
                <Button variant="ghost" size="icon" onClick={() => setActiveConversation(null)} aria-label="Back">
                  <ChevronLeft className="h-5 w-5" />
                </Button>
              )}
              <UserAvatar person={activeConversation.otherParticipant} />
              <div className="min-w-0 flex-1">
                <CardTitle className="truncate text-base">{activeConversation.otherParticipant.name}</CardTitle>
                <Badge variant="outline" className="mt-0.5 h-5 px-2 py-0 text-xs">
                  {roleLabel(activeConversation.otherParticipant.role)}
                </Badge>
              </div>
              {canDelete && (
                <Button variant="ghost" size="icon" onClick={handleDelete} aria-label="Delete conversation">
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardHeader>

          <div ref={scrollRef} onScroll={handleScroll} className="min-h-0 flex-1 overflow-y-auto p-4">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <MessageSquare className="mb-2 h-10 w-10 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">No messages yet. Say hello!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {messages.map((message, index) => {
                  const mine = sameId(message.senderId, user.id)
                  const showAvatar = index === 0 || !sameId(messages[index - 1].senderId, message.senderId)
                  return (
                    <div key={message.id} className={`group flex items-end gap-2 ${mine ? "justify-end" : "justify-start"}`}>
                      {!mine &&
                        (showAvatar ? (
                          <UserAvatar person={activeConversation.otherParticipant} className="mb-1 h-8 w-8" />
                        ) : (
                          <div className="w-8" />
                        ))}
                      {mine && !message.deleted && (
                        <button
                          type="button"
                          onClick={() => handleDeleteMessage(message)}
                          className="mb-2 rounded p-1 text-muted-foreground transition-opacity hover:text-destructive focus:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                          aria-label="Delete message"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <div
                        className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                          message.deleted
                            ? "border border-dashed bg-transparent text-muted-foreground"
                            : mine
                              ? "rounded-tr-none bg-primary text-primary-foreground"
                              : "rounded-tl-none bg-accent"
                        }`}
                      >
                        {message.deleted ? (
                          <p className="text-sm italic">This message was deleted</p>
                        ) : (
                          renderContent(message.content)
                        )}
                        <div
                          className={`mt-1 flex items-center justify-end gap-1 text-xs ${
                            mine && !message.deleted ? "text-primary-foreground/70" : "text-muted-foreground"
                          }`}
                        >
                          <span>{format(new Date(message.timestamp), "MMM d, h:mm a")}</span>
                          {mine &&
                            !message.deleted &&
                            (message.isRead ? <CheckCheck className="h-3 w-3" /> : <Check className="h-3 w-3" />)}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="flex-shrink-0 border-t p-3">
            {attachment && (
              <div className="relative mb-2 inline-block">
                <img src={attachment} alt="Attachment preview" className="h-16 rounded border" />
                <button
                  type="button"
                  onClick={() => setAttachment(null)}
                  className="absolute -right-2 -top-2 rounded-full bg-destructive p-0.5 text-destructive-foreground"
                  aria-label="Remove attachment"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
            <form onSubmit={handleSend} className="flex items-center gap-2">
              <Input
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Type your message..."
                className="flex-1"
              />
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
              <Button type="button" variant="ghost" size="icon" onClick={() => fileInputRef.current?.click()} aria-label="Attach image">
                <Paperclip className="h-5 w-5 text-muted-foreground" />
              </Button>
              <Button type="submit" size="icon" disabled={(!messageText.trim() && !attachment) || sending} aria-label="Send">
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </>
      ) : (
        <div className="flex h-full flex-col items-center justify-center p-6 text-center">
          <div className="mb-4 rounded-full bg-primary/5 p-6">
            <MessageSquare className="h-12 w-12 text-primary/40" />
          </div>
          <h3 className="mb-2 text-xl font-medium">No conversation selected</h3>
          <p className="max-w-md text-sm text-muted-foreground">
            Pick a conversation from the list, or choose someone to start a new one.
          </p>
        </div>
      )}
    </Card>
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-col space-y-1">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Chat</h2>
        <p className="text-sm text-muted-foreground sm:text-base">Message trainees, trainers and staff</p>
      </div>

      <div className="grid h-[calc(100dvh-14rem)] min-h-[420px] grid-cols-1 gap-4 md:grid-cols-3">
        {(!isMobile || !activeConversation) && listPanel}
        {(!isMobile || activeConversation) && chatPanel}
      </div>
    </div>
  )
}

export default Chat