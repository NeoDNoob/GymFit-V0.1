"use client"

import { useState, useEffect } from "react"
import { useAuth } from "../../contexts/AuthContext"
import { useSchedule } from "../../contexts/ScheduleContext"
import { CalendarIcon, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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

const TrainerSchedule = () => {
  const { user } = useAuth()
  const { appointments, fetchAppointments } = useSchedule()

  const [date, setDate] = useState(new Date())
  const [trainees, setTrainees] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchAppointments()
    fetchTrainees()
  }, [])

  const fetchTrainees = async () => {
    try {
      const traineesResponse = await axios.get("http://localhost:3001/users?role=trainee")
      setTrainees(traineesResponse.data)
    } catch (error) {
      console.error("Error fetching trainees:", error)
      toast.error("Failed to load trainees")
    }
  }

  const getAppointmentsForDate = (date) => {
    return appointments.filter((appointment) => isSameDay(new Date(appointment.date), date))
  }

  const getTraineeName = (traineeId) => {
    const trainee = trainees.find((c) => c.id === traineeId)
    return trainee ? trainee.name : "Unknown Trainee"
  }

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

  const getTrainingRegimeLabel = (regime) => {
    const regimes = {
      full_body: "Full Body Workout",
      upper_body: "Upper Body Focus",
      lower_body: "Lower Body Focus",
      cardio: "Cardio Training",
      strength: "Strength Training",
      flexibility: "Flexibility & Mobility",
      hiit: "HIIT Training",
      recovery: "Recovery Session"
    }
    return regimes[regime] || regime
  }

  const getAppointmentStatus = (appointment) => {
    const appointmentDateTime = new Date(`${appointment.date}T${appointment.startTime}`)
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Training Schedule</h2>
        <p className="text-muted-foreground">View your training sessions</p>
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
                <CardDescription>View your schedule for a specific date</CardDescription>
              </CardHeader>
              <CardContent>
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(date) => date && setDate(date)}
                  className="rounded-md border"
                />
              </CardContent>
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
                    </div>
                  ) : (
                    getAppointmentsForDate(date).map((appointment) => {
                      const traineeName = getTraineeName(appointment.traineeId)
                      const status = getAppointmentStatus(appointment)
                      return (
                        <div key={appointment.id} className="flex flex-col space-y-2 rounded-md border p-4">
                          <div className="flex justify-between items-start">
                            <div className="space-y-1">
                              <p className="font-medium">Session with {traineeName}</p>
                              <div className="flex items-center text-sm text-muted-foreground">
                                <Clock className="mr-1 h-4 w-4 text-red-600" />
                                {formatTimeRange(appointment.startTime, appointment.endTime)}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                Training: {getTrainingRegimeLabel(appointment.trainingRegime)}
                              </div>
                              {appointment.notes && (
                                <p className="text-sm text-muted-foreground mt-2">Notes: {appointment.notes}</p>
                              )}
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
                  </div>
                ) : (
                  appointments
                    .sort((a, b) => {
                      const dateA = new Date(`${a.date}T${a.startTime}`);
                      const dateB = new Date(`${b.date}T${b.startTime}`);
                      return dateA - dateB;
                    })
                    .map((appointment) => {
                      const traineeName = getTraineeName(appointment.traineeId)
                      const status = getAppointmentStatus(appointment)
                      return (
                        <div key={appointment.id} className="flex flex-col space-y-2 rounded-md border p-4">
                          <div className="flex justify-between items-start">
                            <div className="space-y-1">
                              <p className="font-medium">Session with {traineeName}</p>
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
                        </div>
                      )
                    })
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default TrainerSchedule
