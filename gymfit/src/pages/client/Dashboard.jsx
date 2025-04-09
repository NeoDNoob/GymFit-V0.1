"use client"

import { useEffect, useState } from "react"
import { useAuth } from "../../contexts/AuthContext"
import { useSchedule } from "../../contexts/ScheduleContext"
import { Calendar, Clock, Dumbbell, User } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useNavigate } from "react-router-dom"
import axios from "axios"
import { format } from "date-fns"

const ClientDashboard = () => {
  const { user } = useAuth()
  const { appointments, fetchAppointments } = useSchedule()
  const [trainers, setTrainers] = useState([])
  const [stats, setStats] = useState({
    totalSessions: 0,
    upcomingSessions: 0,
    completedSessions: 0,
    cancelledSessions: 0,
  })
  const navigate = useNavigate()

  useEffect(() => {
    fetchAppointments()
    fetchTrainers()
  }, [])

  useEffect(() => {
    if (appointments.length > 0) {
      calculateStats()
    }
  }, [appointments])

  const fetchTrainers = async () => {
    try {
      const response = await axios.get("http://localhost:3001/users?role=trainer")
      setTrainers(response.data)
    } catch (error) {
      console.error("Error fetching trainers:", error)
    }
  }

  const calculateStats = () => {
    const now = new Date()

    const upcomingAppointments = appointments.filter(
      (app) => new Date(`${app.date}T${app.time}`) > now && app.status !== "cancelled",
    )

    const completedAppointments = appointments.filter(
      (app) => new Date(`${app.date}T${app.time}`) < now && app.status !== "cancelled",
    )

    const cancelledAppointments = appointments.filter((app) => app.status === "cancelled")

    setStats({
      totalSessions: appointments.length,
      upcomingSessions: upcomingAppointments.length,
      completedSessions: completedAppointments.length,
      cancelledSessions: cancelledAppointments.length,
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Welcome back, {user?.name}!</h2>
        <p className="text-muted-foreground">Here's an overview of your fitness journey and upcoming sessions.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sessions</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalSessions}</div>
            <p className="text-xs text-muted-foreground">All time booked sessions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.upcomingSessions}</div>
            <p className="text-xs text-muted-foreground">Sessions scheduled</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <Dumbbell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.completedSessions}</div>
            <p className="text-xs text-muted-foreground">Sessions completed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cancelled</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.cancelledSessions}</div>
            <p className="text-xs text-muted-foreground">Sessions cancelled</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Upcoming Sessions</CardTitle>
            <CardDescription>Your next scheduled gym sessions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {appointments
                .filter((app) => new Date(`${app.date}T${app.time}`) > new Date() && app.status !== "cancelled")
                .sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`))
                .slice(0, 3)
                .map((appointment) => {
                  const trainer = trainers.find((t) => t.id === appointment.trainerId)
                  return (
                    <div key={appointment.id} className="flex items-center space-x-4 rounded-md border p-4">
                      <div className="flex-1 space-y-1">
                        <p className="text-sm font-medium leading-none">
                          Session with {trainer?.name || "Unknown Trainer"}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(`${appointment.date}T${appointment.time}`), "PPP")} at{" "}
                          {format(new Date(`2000-01-01T${appointment.time}`), "h:mm a")}
                        </p>
                      </div>
                      <Badge variant={appointment.isPaid ? "outline" : "secondary"}>
                        {appointment.isPaid ? "Paid" : "Unpaid"}
                      </Badge>
                    </div>
                  )
                })}

              {appointments.filter(
                (app) => new Date(`${app.date}T${app.time}`) > new Date() && app.status !== "cancelled",
              ).length === 0 && (
                <div className="flex flex-col items-center justify-center h-24 space-y-2">
                  <p className="text-sm text-muted-foreground">No upcoming sessions</p>
                  <Button size="sm" onClick={() => navigate("/client/schedule")}>
                    Book a Session
                  </Button>
                </div>
              )}

              {appointments.filter(
                (app) => new Date(`${app.date}T${app.time}`) > new Date() && app.status !== "cancelled",
              ).length > 0 && (
                <Button variant="outline" className="w-full" onClick={() => navigate("/client/schedule")}>
                  View All Sessions
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Available Trainers</CardTitle>
            <CardDescription>Book a session with one of our trainers</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {trainers.slice(0, 3).map((trainer) => (
                <div key={trainer.id} className="flex items-center space-x-4 rounded-md border p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium leading-none">{trainer.name}</p>
                    <p className="text-sm text-muted-foreground">Fitness Trainer</p>
                  </div>
                  <Button size="sm" onClick={() => navigate("/client/schedule")}>
                    Book
                  </Button>
                </div>
              ))}

              {trainers.length === 0 && (
                <div className="flex items-center justify-center h-24">
                  <p className="text-sm text-muted-foreground">No trainers available</p>
                </div>
              )}

              {trainers.length > 3 && (
                <Button variant="outline" className="w-full" onClick={() => navigate("/client/schedule")}>
                  View All Trainers
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default ClientDashboard
