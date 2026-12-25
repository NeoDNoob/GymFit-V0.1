"use client"

import { useState, useEffect } from "react"
import { useSchedule } from "../../contexts/ScheduleContext"
import { CalendarIcon, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { format } from "date-fns"
import { toast } from "sonner"
import axios from "axios"
import { sameId, startsInFuture } from "@/lib/schedule"

const timeSlots = Array.from({ length: 12 }, (_, i) => `${String(i + 9).padStart(2, "0")}:00:00`)

const regimes = {
  full_body: "Full Body Workout",
  upper_body: "Upper Body Focus",
  lower_body: "Lower Body Focus",
  cardio: "Cardio Training",
  strength: "Strength Training",
  flexibility: "Flexibility & Mobility",
  hiit: "HIIT Training",
  recovery: "Recovery Session",
}

const statusBadges = {
  pending: ["Pending", "secondary"],
  scheduled: ["Scheduled", "default"],
  completed: ["Completed", "outline"],
  declined: ["Declined", "destructive"],
  cancelled: ["Cancelled", "destructive"],
}

const formatTime = (time) => (time ? format(new Date(`2000-01-01T${time}`), "h:mm a") : "Time not set")
const getStatus = (a) => (a.status === "scheduled" && !startsInFuture(a) ? "completed" : a.status)
const canCancel = (a) => ["pending", "scheduled"].includes(a.status) && startsInFuture(a)
const emptyForm = { trainerId: "", trainingRegime: "", startTime: "", endTime: "" }

const ClientSchedule = () => {
  const { appointments, fetchAppointments, bookAppointment, cancelAppointment } = useSchedule()
  const [date, setDate] = useState(new Date())
  const [trainers, setTrainers] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [bookingOpen, setBookingOpen] = useState(false)
  const [toCancel, setToCancel] = useState(null)
  const [busy, setBusy] = useState(false)

  const day = format(date, "yyyy-MM-dd")
  const isPastDay = day < format(new Date(), "yyyy-MM-dd")
  const isPastTime = (time) => new Date(`${day}T${time}`) < new Date()
  const setField = (name) => (value) => setForm((prev) => ({ ...prev, [name]: value }))

  useEffect(() => {
    fetchAppointments()
    Promise.all(["trainer", "trainor"].map((role) => axios.get(`http://localhost:3001/users?role=${role}`)))
      .then((results) => setTrainers(results.flatMap((r) => r.data)))
      .catch((error) => {
        console.error("Error fetching trainers:", error)
        toast.error("Failed to load trainers")
      })
  }, [])

  const sorted = [...appointments].sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`))

  const handleBook = async () => {
    if (form.endTime <= form.startTime) return toast.error("End time must be after start time")
    if (isPastTime(form.startTime)) return toast.error("Cannot book sessions in the past")

    setBusy(true)
    const ok = await bookAppointment({ ...form, date: day, type: "Personal Training", notes: "", isPaid: false })
    setBusy(false)
    if (ok) {
      setBookingOpen(false)
      setForm(emptyForm)
    }
  }

  const handleCancel = async () => {
    setBusy(true)
    const ok = await cancelAppointment(toCancel.id)
    setBusy(false)
    if (ok) setToCancel(null)
  }

  const renderSession = (a) => {
    const [label, variant] = statusBadges[getStatus(a)] || [a.status, "default"]
    const trainer = trainers.find((t) => sameId(t.id, a.trainerId))
    return (
      <div key={a.id} className="space-y-2 rounded-md border p-4">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <p className="font-medium">Session with {trainer?.name || "Unknown Trainer"}</p>
            <div className="flex items-center text-sm text-muted-foreground">
              <CalendarIcon className="mr-1 h-4 w-4 text-red-600" />
              {format(new Date(`${a.date}T00:00`), "MMMM d, yyyy")}
            </div>
            <div className="flex items-center text-sm text-muted-foreground">
              <Clock className="mr-1 h-4 w-4 text-red-600" />
              {formatTime(a.startTime)} - {formatTime(a.endTime)}
            </div>
            <div className="text-sm text-muted-foreground">Training: {regimes[a.trainingRegime] || "N/A"}</div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge variant={variant}>{label}</Badge>
            <Badge variant={a.isPaid ? "outline" : "secondary"}>{a.isPaid ? "Paid" : "Unpaid"}</Badge>
          </div>
        </div>
        {canCancel(a) && (
          <Button size="sm" variant="outline" onClick={() => setToCancel(a)}>
            {a.status === "pending" ? "Cancel Request" : "Cancel Session"}
          </Button>
        )}
      </div>
    )
  }

  const renderList = (list, emptyText) =>
    list.length ? list.map(renderSession) : <p className="py-10 text-center text-sm text-muted-foreground">{emptyText}</p>

  const renderSelect = (label, name, options) => (
    <div className="space-y-2">
      <label className="text-sm font-medium">{label}</label>
      <Select value={form[name]} onValueChange={setField(name)}>
        <SelectTrigger>
          <SelectValue placeholder={`Select ${label.toLowerCase()}`} />
        </SelectTrigger>
        <SelectContent>
          {options.map(([value, text, disabled]) => (
            <SelectItem key={value} value={value} disabled={disabled}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Schedule</h2>
        <p className="text-muted-foreground">Book and manage your training sessions</p>
      </div>

      <Tabs defaultValue="calendar" className="space-y-4">
        <TabsList>
          <TabsTrigger value="calendar">Calendar</TabsTrigger>
          <TabsTrigger value="list">List View</TabsTrigger>
        </TabsList>

        <TabsContent value="calendar">
          <div className="flex flex-col md:flex-row gap-4">
            <Card className="w-[300px]">
              <CardHeader>
                <CardTitle>Select Date</CardTitle>
                <CardDescription>Choose a date for your training session</CardDescription>
              </CardHeader>
              <CardContent>
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(d) => d && setDate(d)}
                  className="rounded-md border"
                  disabled={(d) => d < new Date(new Date().setHours(0, 0, 0, 0))}
                />
              </CardContent>
              <CardFooter>
                <Button className="w-full" disabled={isPastDay} onClick={() => setBookingOpen(true)}>
                  Book Session
                </Button>
              </CardFooter>
            </Card>

            <Card className="flex-1">
              <CardHeader>
                <CardTitle>Sessions on {format(date, "MMMM d, yyyy")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {renderList(sorted.filter((a) => a.date === day), "No sessions scheduled for this date")}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="list">
          <Card>
            <CardHeader>
              <CardTitle>All Sessions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">{renderList(sorted, "No sessions scheduled")}</CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={bookingOpen} onOpenChange={setBookingOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Book a Training Session</DialogTitle>
            <DialogDescription>Request a session on {format(date, "MMMM d, yyyy")}.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {renderSelect("Trainer", "trainerId", trainers.map((t) => [String(t.id), t.name]))}
            {renderSelect("Training regime", "trainingRegime", Object.entries(regimes))}
            {renderSelect("Start time", "startTime", timeSlots.slice(0, -1).map((t) => [t, formatTime(t), isPastTime(t)]))}
            {renderSelect("End time", "endTime", timeSlots.map((t) => [t, formatTime(t), isPastTime(t) || t <= form.startTime]))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBookingOpen(false)}>
              Close
            </Button>
            <Button onClick={handleBook} disabled={busy || Object.values(form).some((v) => !v)}>
              {busy ? "Booking..." : "Book Session"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!toCancel} onOpenChange={(open) => !open && setToCancel(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Cancel Session</DialogTitle>
            <DialogDescription>Are you sure you want to cancel? This cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToCancel(null)}>
              No, Keep It
            </Button>
            <Button variant="destructive" onClick={handleCancel} disabled={busy}>
              {busy ? "Cancelling..." : "Yes, Cancel"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default ClientSchedule