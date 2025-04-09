"use client"

import { useState, useEffect } from "react"
import { useAuth } from "../../contexts/AuthContext"
import { useSchedule } from "../../contexts/ScheduleContext"
import { CalendarIcon, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { format, isSameDay } from "date-fns"
import { toast } from "sonner"
import axios from "axios"

const ClientSchedule = () => {
  const { user } = useAuth()
  const { appointments, fetchAppointments, bookAppointment, cancelAppointment, markAsPaid } = useSchedule()

  const [date, setDate] = useState(new Date())
  const [trainers, setTrainers] = useState([])
  const [selectedTrainer, setSelectedTrainer] = useState("")
  const [selectedTime, setSelectedTime] = useState("")
  const [bookingDialog, setBookingDialog] = useState(false)
  const [cancelDialog, setCancelDialog] = useState(false)
  const [selectedAppointment, setSelectedAppointment] = useState(null)
  const [loading, setLoading] = useState(false)

  const timeSlots = [
    "09:00:00",
    "10:00:00",
    "11:00:00",
    "12:00:00",
    "13:00:00",
    "14:00:00",
    "15:00:00",
    "16:00:00",
    "17:00:00",
  ]

  useEffect(() => {
    fetchAppointments()
    fetchTrainers()
  }, [])

  const fetchTrainers = async () => {
    try {
      const response = await axios.get("http://localhost:3001/users?role=trainer")
      setTrainers(response.data)
    } catch (error) {
      console.error("Error fetching trainers:", error)
      toast.error("Failed to load trainers")
    }
  }

  const handleBookSession = async () => {
    if (!selectedTrainer || !selectedTime) {
      toast.error("Please select a trainer and time slot")
      return
    }

    setLoading(true)

    const appointmentData = {
      trainerId: selectedTrainer,
      date: format(date, "yyyy-MM-dd"),
      time: selectedTime,
      type: "Personal Training",
      notes: "",
      status: "scheduled",
    }

    const success = await bookAppointment(appointmentData)

    if (success) {
      setBookingDialog(false)
      setSelectedTrainer("")
      setSelectedTime("")
    }

    setLoading(false)
  }

  const handleCancelAppointment = async () => {
    if (!selectedAppointment) return

    setLoading(true)
    const success = await cancelAppointment(selectedAppointment.id)

    if (success) {
      setCancelDialog(false)
      setSelectedAppointment(null)
    }

    setLoading(false)
  }

  const handleMarkAsPaid = async (appointmentId) => {
    await markAsPaid(appointmentId)
  }

  const getAppointmentsForDate = (date) => {
    return appointments.filter((appointment) => isSameDay(new Date(appointment.date), date))
  }

  const isTimeSlotAvailable = (time) => {
    if (!selectedTrainer) return true

    return !appointments.some(
      (appointment) =>
        appointment.trainerId === selectedTrainer &&
        appointment.date === format(date, "yyyy-MM-dd") &&
        appointment.time === time &&
        appointment.status !== "cancelled",
    )
  }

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

        <TabsContent value="calendar" className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <Card className="flex-1">
              <CardHeader>
                <CardTitle>Select Date</CardTitle>
                <CardDescription>Choose a date for your training session</CardDescription>
              </CardHeader>
              <CardContent>
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(date) => date && setDate(date)}
                  className="rounded-md border"
                  disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                />
              </CardContent>
              <CardFooter>
                <Button onClick={() => setBookingDialog(true)} className="w-full">
                  Book Session
                </Button>
              </CardFooter>
            </Card>

            <Card className="flex-1">
              <CardHeader>
                <CardTitle>Sessions on {format(date, "MMMM d, yyyy")}</CardTitle>
                <CardDescription>Your scheduled sessions for this date</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {getAppointmentsForDate(date).length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 space-y-2">
                      <p className="text-sm text-muted-foreground">No sessions scheduled for this date</p>
                      <Button size="sm" onClick={() => setBookingDialog(true)}>
                        Book a Session
                      </Button>
                    </div>
                  ) : (
                    getAppointmentsForDate(date).map((appointment) => {
                      const trainer = trainers.find((t) => t.id === appointment.trainerId)
                      return (
                        <div key={appointment.id} className="flex flex-col space-y-2 rounded-md border p-4">
                          <div className="flex justify-between items-start">
                            <div className="space-y-1">
                              <p className="font-medium">Session with {trainer?.name || "Unknown Trainer"}</p>
                              <div className="flex items-center text-sm text-muted-foreground">
                                <Clock className="mr-1 h-4 w-4" />
                                {format(new Date(`2000-01-01T${appointment.time}`), "h:mm a")}
                              </div>
                            </div>
                            <Badge
                              variant={
                                appointment.status === "cancelled"
                                  ? "destructive"
                                  : appointment.isPaid
                                    ? "outline"
                                    : "secondary"
                              }
                            >
                              {appointment.status === "cancelled"
                                ? "Cancelled"
                                : appointment.isPaid
                                  ? "Paid"
                                  : "Unpaid"}
                            </Badge>
                          </div>

                          {appointment.status !== "cancelled" && (
                            <div className="flex space-x-2 pt-2">
                              {!appointment.isPaid && (
                                <Button size="sm" variant="outline" onClick={() => handleMarkAsPaid(appointment.id)}>
                                  Mark as Paid
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => {
                                  setSelectedAppointment(appointment)
                                  setCancelDialog(true)
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          )}
                        </div>
                      )
                    })
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="list">
          <Card>
            <CardHeader>
              <CardTitle>All Sessions</CardTitle>
              <CardDescription>View all your scheduled sessions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {appointments.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-40 space-y-2">
                    <p className="text-sm text-muted-foreground">No sessions scheduled</p>
                    <Button size="sm" onClick={() => setBookingDialog(true)}>
                      Book a Session
                    </Button>
                  </div>
                ) : (
                  appointments
                    .sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`))
                    .map((appointment) => {
                      const trainer = trainers.find((t) => t.id === appointment.trainerId)
                      const appointmentDate = new Date(`${appointment.date}T${appointment.time}`)
                      const isPast = appointmentDate < new Date()

                      return (
                        <div key={appointment.id} className="flex flex-col space-y-2 rounded-md border p-4">
                          <div className="flex justify-between items-start">
                            <div className="space-y-1">
                              <p className="font-medium">Session with {trainer?.name || "Unknown Trainer"}</p>
                              <div className="flex items-center text-sm text-muted-foreground">
                                <CalendarIcon className="mr-1 h-4 w-4" />
                                {format(new Date(appointment.date), "MMMM d, yyyy")}
                                <Clock className="ml-2 mr-1 h-4 w-4" />
                                {format(new Date(`2000-01-01T${appointment.time}`), "h:mm a")}
                              </div>
                            </div>
                            <div className="flex space-x-2">
                              {isPast && appointment.status !== "cancelled" && (
                                <Badge variant="default">Completed</Badge>
                              )}
                              <Badge
                                variant={
                                  appointment.status === "cancelled"
                                    ? "destructive"
                                    : appointment.isPaid
                                      ? "outline"
                                      : "secondary"
                                }
                              >
                                {appointment.status === "cancelled"
                                  ? "Cancelled"
                                  : appointment.isPaid
                                    ? "Paid"
                                    : "Unpaid"}
                              </Badge>
                            </div>
                          </div>

                          {!isPast && appointment.status !== "cancelled" && (
                            <div className="flex space-x-2 pt-2">
                              {!appointment.isPaid && (
                                <Button size="sm" variant="outline" onClick={() => handleMarkAsPaid(appointment.id)}>
                                  Mark as Paid
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => {
                                  setSelectedAppointment(appointment)
                                  setCancelDialog(true)
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          )}
                        </div>
                      )
                    })
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Book Session Dialog */}
      <Dialog open={bookingDialog} onOpenChange={setBookingDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Book a Training Session</DialogTitle>
            <DialogDescription>
              Select a trainer and time slot for your session on {format(date, "MMMM d, yyyy")}.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Trainer</label>
              <Select value={selectedTrainer} onValueChange={setSelectedTrainer}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a trainer" />
                </SelectTrigger>
                <SelectContent>
                  {trainers.map((trainer) => (
                    <SelectItem key={trainer.id} value={trainer.id}>
                      {trainer.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Time Slot</label>
              <Select value={selectedTime} onValueChange={setSelectedTime}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a time" />
                </SelectTrigger>
                <SelectContent>
                  {timeSlots.map((time) => (
                    <SelectItem key={time} value={time} disabled={!isTimeSlotAvailable(time)}>
                      {format(new Date(`2000-01-01T${time}`), "h:mm a")}
                      {!isTimeSlotAvailable(time) && " (Unavailable)"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setBookingDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleBookSession} disabled={loading}>
              {loading ? "Booking..." : "Book Session"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Appointment Dialog */}
      <Dialog open={cancelDialog} onOpenChange={setCancelDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Cancel Session</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel this session? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelDialog(false)}>
              No, Keep It
            </Button>
            <Button variant="destructive" onClick={handleCancelAppointment} disabled={loading}>
              {loading ? "Cancelling..." : "Yes, Cancel Session"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default ClientSchedule
