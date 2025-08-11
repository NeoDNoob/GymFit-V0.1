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

      // Filter appointments based on user role and relationships
      if (user.role === "trainee" || user.role === "client") {
        url += `?traineeId=${user.id}`
      } else if (user.role === "trainer" || user.role === "trainor") {
        url += `?trainerId=${user.id}`
      }

      const response = await axios.get(url)

      // Filter appointments to ensure they belong to the current user
      const filteredAppointments = response.data.filter(appointment => {
        if (user.role === "trainee" || user.role === "client") {
          return appointment.traineeId === user.id
        } else if (user.role === "trainer" || user.role === "trainor") {
          return appointment.trainerId === user.id
        }
        return false
      })

      // Only update state if there are changes
      if (JSON.stringify(filteredAppointments) !== JSON.stringify(appointments)) {
        setAppointments(filteredAppointments)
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
        `http://localhost:3001/appointments?date=${appointmentData.date}&trainerId=${appointmentData.trainerId}`,
      )

      // Check if there are any overlapping appointments
      const hasConflict = conflictCheck.data.some((existingAppointment) => {
        if (existingAppointment.status === "cancelled") return false;
        
        const existingStart = new Date(`${existingAppointment.date}T${existingAppointment.startTime}`);
        const existingEnd = new Date(`${existingAppointment.date}T${existingAppointment.endTime}`);
        const newStart = new Date(`${appointmentData.date}T${appointmentData.startTime}`);
        const newEnd = new Date(`${appointmentData.date}T${appointmentData.endTime}`);
        
        return (newStart < existingEnd && newEnd > existingStart);
      });

      if (hasConflict) {
        toast.error("This time slot overlaps with an existing appointment");
        return false;
      }

      // Get trainee name for notification
      const traineeResponse = await axios.get(`http://localhost:3001/users/${user.id}`);
      const traineeName = traineeResponse.data.name;

      // Get trainer name for notification
      const trainerResponse = await axios.get(`http://localhost:3001/users/${appointmentData.trainerId}`);
      const trainerName = trainerResponse.data.name;

      // Create appointment with scheduled status
      const response = await axios.post("http://localhost:3001/appointments", {
        ...appointmentData,
        traineeId: user.id,
        status: "scheduled", // Set status directly to scheduled
        createdAt: new Date().toISOString(),
      });

      // Update local state immediately for real-time feel
      setAppointments((prev) => [...prev, response.data]);
      toast.success("Session booked successfully");

      // Create notification for trainer
      await axios.post("http://localhost:3001/notifications", {
        userId: appointmentData.trainerId,
        type: "session_booked",
        message: `${traineeName} has booked a ${appointmentData.trainingRegime} session on ${appointmentData.date} from ${appointmentData.startTime} to ${appointmentData.endTime}`,
        isRead: false,
        createdAt: new Date().toISOString(),
      });

      // Get all admins and owners
      const adminsResponse = await axios.get("http://localhost:3001/users?role=admin");
      const ownersResponse = await axios.get("http://localhost:3001/users?role=owner");
      const adminsAndOwners = [...adminsResponse.data, ...ownersResponse.data];

      // Create notifications for admins and owners
      await Promise.all(
        adminsAndOwners.map((admin) =>
          axios.post("http://localhost:3001/notifications", {
            userId: admin.id,
            type: "session_booked",
            message: `${traineeName} has successfully booked a ${appointmentData.trainingRegime} session with ${trainerName} on ${appointmentData.date} from ${appointmentData.startTime} to ${appointmentData.endTime}`,
            isRead: false,
            createdAt: new Date().toISOString(),
          })
        )
      );

      return true;
    } catch (error) {
      console.error("Error booking appointment:", error);
      toast.error("Failed to book session");
      return false;
    } finally {
      setLoading(false);
    }
  };

  const cancelAppointment = async (appointmentId) => {
    try {
      setLoading(true)

      // Get appointment details first
      const appointmentResponse = await axios.get(`http://localhost:3001/appointments/${appointmentId}`)
      const appointment = appointmentResponse.data

      // Get user name for notification
      const userResponse = await axios.get(`http://localhost:3001/users/${user.id}`)
      const userName = userResponse.data.name

      // Get other user's name for notification
      const otherUserId = user.role === "trainee" ? appointment.trainerId : appointment.traineeId
      const otherUserResponse = await axios.get(`http://localhost:3001/users/${otherUserId}`)
      const otherUserName = otherUserResponse.data.name

      // Update appointment status
      await axios.patch(`http://localhost:3001/appointments/${appointmentId}`, {
        status: "cancelled",
      })

      // Update local state immediately
      setAppointments(appointments.map((app) => (app.id === appointmentId ? { ...app, status: "cancelled" } : app)))

      // Create notification for the other party
      const notifyUserId = user.role === "trainee" ? appointment.trainerId : appointment.traineeId
      await axios.post("http://localhost:3001/notifications", {
        userId: notifyUserId,
        type: "session_cancelled",
        message: `${userName} cancelled the session scheduled for ${appointment.date} at ${appointment.time}`,
        isRead: false,
        createdAt: new Date().toISOString(),
      })

      // Notify admins and owners
      const adminsResponse = await axios.get("http://localhost:3001/users?role=admin")
      const ownersResponse = await axios.get("http://localhost:3001/users?role=owner")
      const adminsAndOwners = [...adminsResponse.data, ...ownersResponse.data]

      // Create notifications for admins and owners
      await Promise.all(
        adminsAndOwners.map((admin) =>
          axios.post("http://localhost:3001/notifications", {
            userId: admin.id,
            type: "session_cancelled_admin",
            message: `${userName} cancelled their session with ${otherUserName} on ${appointment.date} at ${appointment.time}`,
            isRead: false,
            createdAt: new Date().toISOString(),
          })
        )
      )

      toast.success("Session cancelled successfully")
      return true
    } catch (error) {
      console.error("Error cancelling appointment:", error)
      toast.error("Failed to cancel session")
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
