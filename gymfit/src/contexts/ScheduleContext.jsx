"use client"

import { createContext, useContext, useState, useEffect, useRef } from "react"
import axios from "axios"
import { toast } from "sonner"
import { useAuth } from "./AuthContext"

const ScheduleContext = createContext()

export const useSchedule = () => useContext(ScheduleContext)

export const ScheduleProvider = ({ children }) => {
  const { user } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const pollingInterval = useRef(null)

  useEffect(() => {
    if (user) {
      fetchAppointments()

      // Set up polling for real-time updates
      pollingInterval.current = setInterval(() => {
        fetchAppointments(true)
      }, 10000) // Poll every 10 seconds
    }

    return () => {
      if (pollingInterval.current) {
        clearInterval(pollingInterval.current)
      }
    }
  }, [user, refreshTrigger])

  const fetchAppointments = async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      let url = "http://localhost:3001/appointments"

      // Filter appointments based on user role
      if (user.role === "client") {
        url += `?clientId=${user.id}`
      } else if (user.role === "trainer") {
        url += `?trainerId=${user.id}`
      }

      const response = await axios.get(url)

      // Only update state if there are changes
      if (JSON.stringify(response.data) !== JSON.stringify(appointments)) {
        setAppointments(response.data)
      }
    } catch (error) {
      console.error("Error fetching appointments:", error)
      if (!silent) toast.error("Failed to load appointments")
    } finally {
      if (!silent) setLoading(false)
    }
  }

  const refreshAppointments = () => {
    setRefreshTrigger((prev) => prev + 1)
  }

  const bookAppointment = async (appointmentData) => {
    try {
      setLoading(true)

      // Check for conflicts
      const conflictCheck = await axios.get(
        `http://localhost:3001/appointments?date=${appointmentData.date}&time=${appointmentData.time}&trainerId=${appointmentData.trainerId}`,
      )

      if (conflictCheck.data.length > 0) {
        toast.error("This time slot is already booked")
        return false
      }

      // Create appointment
      const response = await axios.post("http://localhost:3001/appointments", {
        ...appointmentData,
        clientId: user.id,
        status: "scheduled",
        isPaid: false,
        createdAt: new Date().toISOString(),
      })

      // Update local state immediately for real-time feel
      setAppointments((prev) => [...prev, response.data])
      toast.success("Appointment booked successfully")

      // Create notification for trainer
      await axios.post("http://localhost:3001/notifications", {
        userId: appointmentData.trainerId,
        type: "new_appointment",
        message: `New appointment booked for ${appointmentData.date} at ${appointmentData.time}`,
        isRead: false,
        createdAt: new Date().toISOString(),
      })

      return true
    } catch (error) {
      console.error("Error booking appointment:", error)
      toast.error("Failed to book appointment")
      return false
    } finally {
      setLoading(false)
    }
  }

  const cancelAppointment = async (appointmentId) => {
    try {
      setLoading(true)

      // Get appointment details first
      const appointmentResponse = await axios.get(`http://localhost:3001/appointments/${appointmentId}`)
      const appointment = appointmentResponse.data

      // Update appointment status
      await axios.patch(`http://localhost:3001/appointments/${appointmentId}`, {
        status: "cancelled",
      })

      // Update local state immediately
      setAppointments(appointments.map((app) => (app.id === appointmentId ? { ...app, status: "cancelled" } : app)))

      toast.success("Appointment cancelled successfully")

      // Create notification for the other party
      const notifyUserId = user.role === "client" ? appointment.trainerId : appointment.clientId

      await axios.post("http://localhost:3001/notifications", {
        userId: notifyUserId,
        type: "cancelled_appointment",
        message: `Appointment for ${appointment.date} at ${appointment.time} has been cancelled`,
        isRead: false,
        createdAt: new Date().toISOString(),
      })

      return true
    } catch (error) {
      console.error("Error cancelling appointment:", error)
      toast.error("Failed to cancel appointment")
      return false
    } finally {
      setLoading(false)
    }
  }

  const markAsPaid = async (appointmentId) => {
    try {
      setLoading(true)

      await axios.patch(`http://localhost:3001/appointments/${appointmentId}`, {
        isPaid: true,
        paidAt: new Date().toISOString(),
      })

      // Update local state immediately
      setAppointments(
        appointments.map((app) =>
          app.id === appointmentId ? { ...app, isPaid: true, paidAt: new Date().toISOString() } : app,
        ),
      )

      toast.success("Payment marked as completed")
      return true
    } catch (error) {
      console.error("Error marking payment:", error)
      toast.error("Failed to update payment status")
      return false
    } finally {
      setLoading(false)
    }
  }

  const value = {
    appointments,
    loading,
    fetchAppointments,
    refreshAppointments,
    bookAppointment,
    cancelAppointment,
    markAsPaid,
  }

  return <ScheduleContext.Provider value={value}>{children}</ScheduleContext.Provider>
}
