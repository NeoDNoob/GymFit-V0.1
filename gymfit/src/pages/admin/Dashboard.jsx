"use client"

import { useEffect, useState } from "react"
import { useAuth } from "../../contexts/AuthContext"
import { useSchedule } from "../../contexts/ScheduleContext"
import { Calendar, Clock, Dumbbell, User, MessageSquare, X } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useNavigate } from "react-router-dom"
import axios from "axios"
import { format } from "date-fns"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { toast } from "sonner"
import { sameId } from "@/lib/schedule"

const TrainorDashboard = () => {
  const { user } = useAuth()
  const { appointments, fetchAppointments } = useSchedule()
  const [trainees, setTrainees] = useState([])
  const [stats, setStats] = useState({
    totalSessions: 0,
    upcomingSessions: 0,
    completedSessions: 0,
    cancelledSessions: 0,
  })
  const navigate = useNavigate()

  const role = user?.role?.toLowerCase()
  const isClient = role === "trainee" || role === "client"
  const isTrainer = role === "trainer" || role === "trainor"
  const base = isClient ? "/client" : isTrainer ? "/trainer" : `/${role}`
  const hasSchedule = isClient || isTrainer
  const otherLabel = isClient ? "Trainer" : "Trainee"
  const otherKey = isClient ? "trainerId" : "traineeId"

  useEffect(() => {
    fetchAppointments()
    fetchTrainees()
  }, [])

  useEffect(() => {
    if (appointments.length > 0) {
      calculateStats()
    }
  }, [appointments])

  const fetchTrainees = async () => {
    try {
      const roles = isClient ? ["trainer", "trainor"] : ["trainee", "client"]
      const results = await Promise.all(roles.map((r) => axios.get(`http://localhost:3001/users?role=${r}`)))
      setTrainees(results.flatMap((r) => r.data))
    } catch (error) {
      console.error("Error fetching users:", error)
      toast.error(`Failed to load ${otherLabel.toLowerCase()}s`)
    }
  }

  const calculateStats = () => {
    const now = new Date()

    // Only count scheduled and cancelled for total
    const relevantAppointments = appointments.filter(
      (app) => app.status === "scheduled" || app.status === "cancelled"
    )

    const upcomingAppointments = appointments.filter(
      (app) => new Date(`${app.date}T${app.startTime}`) > now && app.status === "scheduled",
    )

    // Completed: only scheduled and in the past
    const completedAppointments = appointments.filter(
      (app) => new Date(`${app.date}T${app.startTime}`) < now && app.status === "scheduled"
    )

    const cancelledAppointments = appointments.filter((app) => app.status === "cancelled")

    setStats({
      totalSessions: relevantAppointments.length,
      upcomingSessions: upcomingAppointments.length,
      completedSessions: completedAppointments.length,
      cancelledSessions: cancelledAppointments.length,
    })
  }

  const isSessionCompleted = (appointment) => {
    const now = new Date()
    const appointmentDateTime = new Date(`${appointment.date}T${appointment.startTime}`)
    return appointmentDateTime < now && appointment.status === "scheduled"
  }

  const getSessionStatus = (appointment) => {
    if (isSessionCompleted(appointment)) {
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
      case "scheduled":
        return (
          <Badge variant="outline" className="bg-black text-white">
            Scheduled
          </Badge>
        )
      case "cancelled":
        return (
          <Badge variant="destructive">
            Cancelled
          </Badge>
        )
      default:
        return (
          <Badge variant="secondary">
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </Badge>
        )
    }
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
    return regimes[regime] || regime || "N/A"
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Welcome back, {user?.name}!</h2>
        <p className="text-muted-foreground">Here's an overview of your training schedule and {otherLabel.toLowerCase()}s.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base font-semibold text-foreground">Total Sessions</CardTitle>
            <Calendar className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{stats.totalSessions}</div>
            <p className="text-xs text-muted-foreground">All time sessions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base font-semibold text-foreground">Upcoming</CardTitle>
            <Clock className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{stats.upcomingSessions}</div>
            <p className="text-xs text-muted-foreground">Sessions scheduled</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base font-semibold text-foreground">Completed</CardTitle>
            <Dumbbell className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{stats.completedSessions}</div>
            <p className="text-xs text-muted-foreground">Sessions completed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base font-semibold text-foreground">Cancelled</CardTitle>
            <Calendar className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.cancelledSessions}</div>
            <p className="text-xs text-muted-foreground">Sessions cancelled</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Today's Schedule</CardTitle>
            <CardDescription>Your sessions for today</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {appointments
                .filter((app) => {
                  const today = new Date()
                  const appDate = new Date(app.date)
                  return (
                    appDate.getDate() === today.getDate() &&
                    appDate.getMonth() === today.getMonth() &&
                    appDate.getFullYear() === today.getFullYear() &&
                    (app.status === "scheduled" || isSessionCompleted(app))
                  )
                })
                .sort((a, b) => new Date(`2000-01-01T${a.startTime}`) - new Date(`2000-01-01T${b.startTime}`))
                .map((appointment) => {
                  const trainee = trainees.find((t) => sameId(t.id, appointment[otherKey]))
                  const sessionStatus = getSessionStatus(appointment)
                  return (
                    <div key={appointment.id} className="flex items-center space-x-4 rounded-md border p-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={trainee?.avatar} alt={trainee?.name} />
                          <AvatarFallback>{trainee?.name?.charAt(0)}</AvatarFallback>
                        </Avatar>
                      </div>
                      <div className="flex-1 space-y-1">
                        <p className="text-sm font-medium leading-none">{trainee?.name || `Unknown ${otherLabel}`}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatTimeRange(appointment.startTime, appointment.endTime)}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant={appointment.isPaid ? "outline" : "secondary"}>
                          {appointment.isPaid ? "Paid" : "Unpaid"}
                        </Badge>
                        {getStatusBadge(sessionStatus)}
                      </div>
                    </div>
                  )
                })}

              {appointments.filter((app) => {
                const today = new Date()
                const appDate = new Date(app.date)
                return (
                  appDate.getDate() === today.getDate() &&
                  appDate.getMonth() === today.getMonth() &&
                  appDate.getFullYear() === today.getFullYear() &&
                  (app.status === "scheduled" || isSessionCompleted(app))
                )
              }).length === 0 && (
                <div className="flex flex-col items-center justify-center h-24 space-y-2">
                  <p className="text-sm text-muted-foreground">No sessions scheduled for today</p>
                  {hasSchedule && (
                    <Button size="sm" onClick={() => navigate(`${base}/schedule`)}>
                      View Schedule
                    </Button>
                    )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Your {otherLabel}s</CardTitle>
            <CardDescription>{isClient ? "Trainers you train with" : "Trainees you're currently training"}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {appointments
                .filter(app => app.status === "scheduled" || (app.status !== "cancelled" && app.status !== "declined" && new Date(`${app.date}T${app.startTime}`) < new Date()))
                .map((app) => app[otherKey])
                .filter((traineeId, index, self) => self.indexOf(traineeId) === index)
                .map((traineeId) => {
                  const trainee = trainees.find((t) => sameId(t.id, traineeId))
                  if (!trainee) return null
                  return (
                    <div key={trainee.id} className="flex items-center space-x-4 rounded-md border p-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={trainee.avatar} alt={trainee.name} />
                          <AvatarFallback>{trainee.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                      </div>
                      <div>
                        <p className="text-sm font-medium leading-none">{trainee.name}</p>
                        <p className="text-sm text-muted-foreground">{otherLabel}</p>
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => navigate(`${base}/chat?userId=${trainee.id}`)}>
                        <MessageSquare className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  )
                })}

              {appointments
                .filter(app => app.status === "scheduled" || (app.status !== "cancelled" && app.status !== "declined" && new Date(`${app.date}T${app.startTime}`) < new Date()))
                .map((app) => app[otherKey])
                .filter((traineeId, index, self) => self.indexOf(traineeId) === index).length === 0 && (
                <div className="flex items-center justify-center h-24">
                  <p className="text-sm text-muted-foreground">No active {otherLabel.toLowerCase()}s</p>
                </div>
              )}

              {appointments
                .filter(app => app.status === "scheduled" || (app.status !== "cancelled" && app.status !== "declined" && new Date(`${app.date}T${app.startTime}`) < new Date()))
                .map((app) => app[otherKey])
                .filter((traineeId, index, self) => self.indexOf(traineeId) === index).length > 5 && hasSchedule && (
                  <Button variant="outline" className="w-full" onClick={() => navigate(`${base}/schedule`)}>
                    View All {otherLabel}s
                  </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upcoming Sessions</CardTitle>
          <CardDescription>Your upcoming training sessions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {appointments
              .filter((app) => {
                const now = new Date()
                const nextWeek = new Date()
                nextWeek.setDate(nextWeek.getDate() + 7)
                const appDate = new Date(`${app.date}T${app.startTime}`)
                return appDate > now && 
                       appDate <= nextWeek && 
                       app.status === "scheduled"
              })
              .sort((a, b) => new Date(`${a.date}T${a.startTime}`) - new Date(`${b.date}T${b.startTime}`))
              .map((appointment) => {
                const trainee = trainees.find((t) => sameId(t.id, appointment[otherKey]))
                return (
                  <div key={appointment.id} className="flex flex-col space-y-2 rounded-md border p-4">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <p className="font-medium">Session with {trainee?.name || `Unknown ${otherLabel}`}</p>
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Calendar className="mr-1 h-4 w-4 text-red-600" />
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
                      <Badge
                        variant={appointment.isPaid ? "outline" : "secondary"}
                      >
                        {appointment.isPaid ? "Paid" : "Unpaid"}
                      </Badge>
                    </div>
                  </div>
                )
              })}

            {appointments.filter((app) => {
              const now = new Date()
              const nextWeek = new Date()
              nextWeek.setDate(nextWeek.getDate() + 7)
              const appDate = new Date(`${app.date}T${app.startTime}`)
              return appDate > now && 
                     appDate <= nextWeek && 
                     app.status === "scheduled"
            }).length === 0 && (
              <div className="flex flex-col items-center justify-center h-24 space-y-2">
                <p className="text-sm text-muted-foreground">No upcoming sessions in the next 7 days</p>
                {hasSchedule && (
                  <Button size="sm" onClick={() => navigate(`${base}/schedule`)}>
                    View Full Schedule
                  </Button>
                  )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default TrainorDashboard