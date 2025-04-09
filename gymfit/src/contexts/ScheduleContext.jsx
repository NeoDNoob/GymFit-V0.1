"use client"

import { createContext, useContext, useState, useEffect } from "react"
import axios from "axios"
import { toast } from "sonner"
import { useAuth } from "./AuthContext"

const ScheduleContext = createContext()

export const useSchedule = () => useContext(ScheduleContext)

export const ScheduleProvider = ({ children }) => {
  const { user } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) {
      fetchAppointments()
    }
  }, [user])

  const fetchAppointments = async () => {
    try {
      setLoading(true)
      let url = "http://localhost:3001/appointments"

      // Filter appointments based on user role
      if (user.role === "client") {
        url += `?clientId=${user.id}`
      } else if (user.role === "trainer") {
        url += `?trainerId=${user.id}`
      }

      const response = await axios.get(url)
      setAppointments(response.data)
    } catch (error) {
      console.error("Error fetching appointments:", error)
      toast.error("Failed to load appointments")
    } finally {
      setLoading(false)
    }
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

      setAppointments([...appointments, response.data])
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

      // Update local state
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

      // Update local state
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
    bookAppointment,
    cancelAppointment,
    markAsPaid,
  }

  return <ScheduleContext.Provider value={value}>{children}</ScheduleContext.Provider>
}
