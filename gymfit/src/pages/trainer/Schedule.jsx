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
  const { appointments, fetchAppointments, cancelAppointment, markAsPaid } = useSchedule()

  const [date, setDate] = useState(new Date())
  const [clients, setClients] = useState([])
  const [cancelDialog, setCancelDialog] = useState(false)
  const [selectedAppointment, setSelectedAppointment] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchAppointments()
    fetchClients()
  }, [])

  const fetchClients = async () => {
    try {
      const response = await axios.get("http://localhost:3001/users?role=client")
      setClients(response.data)
    } catch (error) {
      console.error("Error fetching clients:", error)
      toast.error("Failed to load clients")
    }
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

  const getClientName = (clientId) => {
    const client = clients.find((c) => c.id === clientId)
    return client ? client.name : "Unknown Client"
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Training Schedule</h2>
        <p className="text-muted-foreground">View and manage your training sessions</p>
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
                      const clientName = getClientName(appointment.clientId)
                      return (
                        <div key={appointment.id} className="flex flex-col space-y-2 rounded-md border p-4">
                          <div className="flex justify-between items-start">
                            <div className="space-y-1">
                              <p className="font-medium">Session with {clientName}</p>
                              <div className="flex items-center text-sm text-muted-foreground">
                                <Clock className="mr-1 h-4 w-4" />
                                {format(new Date(`2000-01-01T${appointment.time}`), "h:mm a")}
                              </div>
                              {appointment.notes && (
                                <p className="text-sm text-muted-foreground mt-2">Notes: {appointment.notes}</p>
                              )}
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
                  </div>
                ) : (
                  appointments
                    .sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`))
                    .map((appointment) => {
                      const clientName = getClientName(appointment.clientId)
                      const appointmentDate = new Date(`${appointment.date}T${appointment.time}`)
                      const isPast = appointmentDate < new Date()

                      return (
                        <div key={appointment.id} className="flex flex-col space-y-2 rounded-md border p-4">
                          <div className="flex justify-between items-start">
                            <div className="space-y-1">
                              <p className="font-medium">Session with {clientName}</p>
                              <div className="flex items-center text-sm text-muted-foreground">
                                <CalendarIcon className="mr-1 h-4 w-4" />
                                {format(new Date(appointment.date), "MMMM d, yyyy")}
                                <Clock className="ml-2 mr-1 h-4 w-4" />
                                {format(new Date(`2000-01-01T${appointment.time}`), "h:mm a")}
                              </div>
                              {appointment.notes && (
                                <p className="text-sm text-muted-foreground mt-2">Notes: {appointment.notes}</p>
                              )}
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

export default TrainerSchedule
