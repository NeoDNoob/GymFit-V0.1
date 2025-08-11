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
  const { appointments, fetchAppointments, bookAppointment, cancelAppointment } = useSchedule()

  const [date, setDate] = useState(new Date())
  const [trainers, setTrainers] = useState([])
  const [selectedTrainer, setSelectedTrainer] = useState("")
  const [startTime, setStartTime] = useState("")
  const [endTime, setEndTime] = useState("")
  const [trainingRegime, setTrainingRegime] = useState("")
  const [bookingDialog, setBookingDialog] = useState(false)
  const [cancelDialog, setCancelDialog] = useState(false)
  const [selectedAppointment, setSelectedAppointment] = useState(null)
  const [loading, setLoading] = useState(false)

  const timeSlots = [
    "09:00:00", "10:00:00", "11:00:00", "12:00:00", "13:00:00",
    "14:00:00", "15:00:00", "16:00:00", "17:00:00", "18:00:00",
    "19:00:00", "20:00:00"
  ]

  const formatTimeRange = (startTime, endTime) => {
    try {
      if (!startTime || !endTime) return "Time not set";
      const start = new Date(`2000-01-01T${startTime}`);
      const end = new Date(`2000-01-01T${endTime}`);
      return `${format(start, "h:mm a")} - ${format(end, "h:mm a")}`;
    } catch (error) {
      console.error("Error formatting time range:", error);
      return "Invalid time";
    }
  };

  const trainingRegimes = [
    { value: "full_body", label: "Full Body Workout" },
    { value: "upper_body", label: "Upper Body Focus" },
    { value: "lower_body", label: "Lower Body Focus" },
    { value: "cardio", label: "Cardio Training" },
    { value: "strength", label: "Strength Training" },
    { value: "flexibility", label: "Flexibility & Mobility" },
    { value: "hiit", label: "HIIT Training" },
    { value: "recovery", label: "Recovery Session" }
  ]

  useEffect(() => {
    fetchAppointments()
    fetchTrainers()
  }, [])

  const fetchTrainers = async () => {
    try {
      const trainerResponse = await axios.get("http://localhost:3001/users?role=trainer")
      const trainorResponse = await axios.get("http://localhost:3001/users?role=trainor")
      const allTrainers = [...trainerResponse.data, ...trainorResponse.data]
      setTrainers(allTrainers)
    } catch (error) {
      console.error("Error fetching trainers:", error)
      toast.error("Failed to load trainers")
    }
  }

  const isTrainerAvailable = (trainerId, selectedDate, startTime, endTime) => {
    // Check if the trainer has any appointments that overlap with the selected time range
    return !appointments.some(
      (appointment) =>
        appointment.trainerId === trainerId &&
        appointment.date === format(selectedDate, "yyyy-MM-dd") &&
        appointment.status !== "cancelled" &&
        (
          (startTime >= appointment.startTime && startTime < appointment.endTime) ||
          (endTime > appointment.startTime && endTime <= appointment.endTime) ||
          (startTime <= appointment.startTime && endTime >= appointment.endTime)
        )
    )
  }

  const getAvailableTrainers = () => {
    if (!startTime || !endTime) return trainers

    return trainers.filter((trainer) =>
      isTrainerAvailable(trainer.id, date, startTime, endTime)
    )
  }

  const handleBookSession = async () => {
    if (!selectedTrainer || !startTime || !endTime || !trainingRegime) {
      toast.error("Please select a trainer, time range, and training regime")
      return
    }

    // Check if end time is after start time
    if (endTime <= startTime) {
      toast.error("End time must be after start time")
      return
    }

    // Check if the selected date and time is in the past
    const selectedDateTime = new Date(`${format(date, "yyyy-MM-dd")}T${startTime}`)
    if (selectedDateTime < new Date()) {
      toast.error("Cannot book sessions in the past")
      return
    }

    setLoading(true)

    const appointmentData = {
      trainerId: selectedTrainer,
      date: format(date, "yyyy-MM-dd"),
      startTime: startTime,
      endTime: endTime,
      trainingRegime: trainingRegime,
      type: "Personal Training",
      notes: "",
      status: "pending",
      isPaid: false
    }

    const success = await bookAppointment(appointmentData)

    if (success) {
      setBookingDialog(false)
      setSelectedTrainer("")
      setStartTime("")
      setEndTime("")
      setTrainingRegime("")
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
    // This function should be removed
  }

  const getAppointmentsForDate = (date) => {
    return appointments.filter((appointment) => isSameDay(new Date(appointment.date), date))
  }

  const getAppointmentStatus = (appointment) => {
    const appointmentDateTime = new Date(`${appointment.date}T${appointment.time}`)
    const isPast = appointmentDateTime < new Date()

    if (isPast && appointment.status === "scheduled") {
      return "completed"
    }
    return appointment.status
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case "completed":
        return (
          <Badge variant="default" className="bg-green-500/10 text-green-500">
            Completed
          </Badge>
        )
      case "declined":
        return (
          <Badge variant="destructive">
            Declined
          </Badge>
        )
      case "pending":
        return (
          <Badge variant="secondary">
            Pending
          </Badge>
        )
      case "cancelled":
        return (
          <Badge variant="destructive">
            Cancelled
          </Badge>
        )
      case "scheduled":
        return (
          <Badge variant="default">
            Scheduled
          </Badge>
        )
      default:
        return (
          <Badge variant="default">
            {status}
          </Badge>
        )
    }
  }

  const getTrainingRegimeLabel = (trainingRegime) => {
    const regime = trainingRegimes.find((r) => r.value === trainingRegime)
    return regime ? regime.label : "Unknown Training Regime"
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
            <Card className="w-[300px]">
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
                <Button 
                  onClick={() => setBookingDialog(true)} 
                  className="w-full"
                  disabled={date < new Date(new Date().setHours(0, 0, 0, 0))}
                >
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
                      const status = getAppointmentStatus(appointment)
                      return (
                        <div key={appointment.id} className="flex flex-col space-y-2 rounded-md border p-4">
                          <div className="flex justify-between items-start">
                            <div className="space-y-1">
                              <p className="font-medium">Session with {trainer?.name || "Unknown Trainer"}</p>
                              <div className="flex items-center text-sm text-muted-foreground">
                                <Clock className="mr-1 h-4 w-4 text-red-600" />
                                {formatTimeRange(appointment.startTime, appointment.endTime)}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                Training: {getTrainingRegimeLabel(appointment.trainingRegime)}
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              {getStatusBadge(status)}
                              <Badge
                                variant={appointment.isPaid ? "outline" : "secondary"}
                              >
                                {appointment.isPaid ? "Paid" : "Unpaid"}
                              </Badge>
                            </div>
                          </div>

                          {status === "scheduled" && (
                            <div className="flex space-x-2 pt-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedAppointment(appointment)
                                  setCancelDialog(true)
                                }}
                              >
                                Cancel Session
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
                    .sort((a, b) => {
                      const dateA = new Date(`${a.date}T${a.startTime}`);
                      const dateB = new Date(`${b.date}T${b.startTime}`);
                      return dateA - dateB;
                    })
                    .map((appointment) => {
                      const trainer = trainers.find((t) => t.id === appointment.trainerId)
                      const status = getAppointmentStatus(appointment)
                      return (
                        <div key={appointment.id} className="flex flex-col space-y-2 rounded-md border p-4">
                          <div className="flex justify-between items-start">
                            <div className="space-y-1">
                              <p className="font-medium">Session with {trainer?.name || "Unknown Trainer"}</p>
                              <div className="flex items-center text-sm text-muted-foreground">
                                <CalendarIcon className="mr-1 h-4 w-4 text-red-600" />
                                {format(new Date(appointment.date), "MMMM d, yyyy")}
                              </div>
                              <div className="flex items-center text-sm text-muted-foreground">
                                <Clock className="mr-1 h-4 w-4 text-red-600" />
                                {formatTimeRange(appointment.startTime, appointment.endTime)}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                Training: {getTrainingRegimeLabel(appointment.trainingRegime)}
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              {getStatusBadge(status)}
                              <Badge
                                variant={appointment.isPaid ? "outline" : "secondary"}
                              >
                                {appointment.isPaid ? "Paid" : "Unpaid"}
                              </Badge>
                            </div>
                          </div>

                          {status === "scheduled" && (
                            <div className="flex space-x-2 pt-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedAppointment(appointment)
                                  setCancelDialog(true)
                                }}
                              >
                                Cancel Session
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
              Select a trainer, time range, and training regime for your session on {format(date, "MMMM d, yyyy")}.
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
                  {getAvailableTrainers().map((trainer) => (
                    <SelectItem key={trainer.id} value={trainer.id}>
                      {trainer.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Training Regime</label>
              <Select value={trainingRegime} onValueChange={setTrainingRegime}>
                <SelectTrigger>
                  <SelectValue placeholder="Select training regime" />
                </SelectTrigger>
                <SelectContent>
                  {trainingRegimes.map((regime) => (
                    <SelectItem key={regime.value} value={regime.value}>
                      {regime.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Start Time</label>
              <Select value={startTime} onValueChange={setStartTime}>
                <SelectTrigger>
                  <SelectValue placeholder="Select start time" />
                </SelectTrigger>
                <SelectContent>
                  {timeSlots.map((time) => {
                    const isPast = new Date(`${format(date, "yyyy-MM-dd")}T${time}`) < new Date()
                    return (
                      <SelectItem 
                        key={time} 
                        value={time} 
                        disabled={isPast}
                      >
                        {format(new Date(`2000-01-01T${time}`), "h:mm a")}
                        {isPast && " (Past)"}
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">End Time</label>
              <Select value={endTime} onValueChange={setEndTime}>
                <SelectTrigger>
                  <SelectValue placeholder="Select end time" />
                </SelectTrigger>
                <SelectContent>
                  {timeSlots.map((time) => {
                    const isPast = new Date(`${format(date, "yyyy-MM-dd")}T${time}`) < new Date()
                    const isBeforeStart = startTime && time <= startTime
                    return (
                      <SelectItem 
                        key={time} 
                        value={time} 
                        disabled={isPast || isBeforeStart}
                      >
                        {format(new Date(`2000-01-01T${time}`), "h:mm a")}
                        {isPast && " (Past)"}
                        {isBeforeStart && " (Before start time)"}
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setBookingDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleBookSession} 
              disabled={loading || !selectedTrainer || !startTime || !endTime || !trainingRegime || new Date(`${format(date, "yyyy-MM-dd")}T${startTime}`) < new Date()}
            >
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
