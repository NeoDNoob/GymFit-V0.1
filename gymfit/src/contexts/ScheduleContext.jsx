"use client"

import { createContext, useContext, useState, useEffect, useRef } from "react"
import axios from "axios"
import { useLiveUpdates } from "../hooks/use-live-updates"
import { toast } from "sonner"
import { useAuth } from "./AuthContext"
import { sameId, missingFields, normalize, findConflict, startsInFuture } from "../lib/schedule"

const API = "http://localhost:3001"

// Best effort: a failed notification must not report a saved booking/cancellation as failed
const notify = async (userIds, type, message) => {
  try {
    const [admins, owners] = await Promise.all([
      axios.get(`${API}/users?role=admin`),
      axios.get(`${API}/users?role=owner`),
    ])
    const staff = [...admins.data, ...owners.data].map((u) => ({ userId: u.id, type: message.staffType, text: message.staff }))
    const direct = userIds.map((userId) => ({ userId, type, text: message.direct }))
    await Promise.all(
      [...direct, ...staff].map((n) =>
        axios.post(`${API}/notifications`, {
          userId: n.userId,
          type: n.type,
          message: n.text,
          isRead: false,
          createdAt: new Date().toISOString(),
        }),
      ),
    )
  } catch (error) {
    console.error("Error sending notifications:", error)
  }
}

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
    } else {
      setAppointments([])
    }

    return () => {
      if (pollingInterval.current) {
        clearInterval(pollingInterval.current)
      }
    }
  }, [user, refreshTrigger])

  const fetchAppointments = async (silent = false) => {
    if (!user) return
    try {
      if (!silent) setLoading(true)
      const response = await axios.get(`${API}/appointments`)

      // Repair older records once, so pages that read the database directly work too
      response.data.forEach((a) => {
        const patch = missingFields(a)
        if (Object.keys(patch).length > 0) {
          axios.patch(`${API}/appointments/${a.id}`, patch).catch((e) => console.error("Repair failed:", e))
        }
      })

      const role = user.role?.toLowerCase()
      const mine = response.data.map(normalize).filter((a) => {
        if (role === "trainee" || role === "client") return sameId(a.traineeId, user.id)
        if (role === "trainer" || role === "trainor") return sameId(a.trainerId, user.id)
        return true // admin and owner see everything
      })

      // Compare against the latest state, not the one captured by the polling interval
      setAppointments((prev) => (JSON.stringify(prev) === JSON.stringify(mine) ? prev : mine))
    } catch (error) {
      console.error("Error fetching appointments:", error)
      if (!silent) toast.error("Failed to load appointments")
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useLiveUpdates(() => fetchAppointments(true))

  const refreshAppointments = () => {
    setRefreshTrigger((prev) => prev + 1)
  }

  const bookAppointment = async (appointmentData) => {
    try {
      setLoading(true)

      const trainer = (await axios.get(`${API}/users/${appointmentData.trainerId}`)).data
      const booking = {
        ...appointmentData,
        trainerId: trainer.id,
        traineeId: user.id,
        time: appointmentData.startTime, // dashboards, payments and staff pages read `time`
        status: "pending", // waits for the trainer's approval
        createdAt: new Date().toISOString(),
      }

      const existing = (await axios.get(`${API}/appointments`)).data
      const taken = "That time is already booked. Please choose another."
      if (findConflict(existing, booking)) {
        toast.error(taken)
        return false
      }

      const response = await axios.post(`${API}/appointments`, booking)

      // Two people can pass the check at once: the earlier booking wins, the later one is removed
      const mineFirst = (other) => `${booking.createdAt}|${response.data.id}` < `${other.createdAt}|${other.id}`
      const after = (await axios.get(`${API}/appointments`)).data
      const rival = findConflict(after, response.data)
      if (rival && !mineFirst(rival)) {
        await axios.delete(`${API}/appointments/${response.data.id}`)
        toast.error(taken)
        return false
      }
      setAppointments((prev) => [...prev, response.data])
      toast.success("Request sent. Waiting for your trainer to approve it.")

      const when = `on ${booking.date} from ${booking.startTime.slice(0, 5)} to ${booking.endTime.slice(0, 5)}`
      await notify([trainer.id], "session_requested", {
        direct: `${user.name} has requested a ${booking.trainingRegime} session ${when}`,
        staffType: "session_requested",
        staff: `${user.name} requested a ${booking.trainingRegime} session with ${trainer.name} ${when}`,
      })
      return true
    } catch (error) {
      console.error("Error booking appointment:", error)
      toast.error("Failed to book session")
      return false
    } finally {
      setLoading(false)
    }
  }

  const cancelAppointment = async (appointmentId) => {
    try {
      setLoading(true)
      const appointment = normalize((await axios.get(`${API}/appointments/${appointmentId}`)).data)

      // Re-check the saved record: it may have changed since the page loaded
      const involved = sameId(appointment.traineeId, user.id) || sameId(appointment.trainerId, user.id)
      if (!involved || !["pending", "scheduled"].includes(appointment.status) || !startsInFuture(appointment)) {
        toast.error("This session can no longer be cancelled")
        fetchAppointments(true)
        return false
      }

      await axios.patch(`${API}/appointments/${appointmentId}`, { status: "cancelled" })
      setAppointments((prev) => prev.map((a) => (sameId(a.id, appointmentId) ? { ...a, status: "cancelled" } : a)))
      toast.success("Session cancelled successfully")

      // Notify whoever did not do the cancelling
      const others = [appointment.trainerId, appointment.traineeId].filter((id) => !sameId(id, user.id))
      const when = `on ${appointment.date} at ${String(appointment.startTime).slice(0, 5)}`
      await notify(others, "session_cancelled", {
        direct: `${user.name} cancelled the session scheduled ${when}`,
        staffType: "session_cancelled_admin",
        staff: `${user.name} cancelled a session scheduled ${when}`,
      })
      return true
    } catch (error) {
      console.error("Error cancelling appointment:", error)
      toast.error("Failed to cancel session")
      return false
    } finally {
      setLoading(false)
    }
  }

  const respondToAppointment = async (appointmentId, approve) => {
    try {
      const all = (await axios.get(`${API}/appointments`)).data.map(normalize)
      const appointment = all.find((a) => sameId(a.id, appointmentId))

      if (!appointment || !sameId(appointment.trainerId, user.id) || appointment.status !== "pending") {
        toast.error("This request is no longer pending")
        fetchAppointments(true)
        return false
      }
      if (approve && !startsInFuture(appointment)) {
        toast.error("This time has already passed")
        return false
      }
      if (approve && findConflict(all.filter((a) => a.status === "scheduled"), appointment)) {
        toast.error("Another approved session already uses this time")
        return false
      }

      const status = approve ? "scheduled" : "declined"
      await axios.patch(`${API}/appointments/${appointmentId}`, { status })
      setAppointments((prev) => prev.map((a) => (sameId(a.id, appointmentId) ? { ...a, status } : a)))
      toast.success(approve ? "Session approved" : "Session declined")

      const verb = approve ? "approved" : "declined"
      const when = `on ${appointment.date} at ${String(appointment.startTime).slice(0, 5)}`
      await notify([appointment.traineeId], approve ? "session_accepted" : "session_declined", {
        direct: `${user.name} ${verb} your session ${when}`,
        staffType: approve ? "session_accepted" : "session_declined_admin",
        staff: `${user.name} ${verb} a session ${when}`,
      })
      return true
    } catch (error) {
      console.error("Error responding to request:", error)
      toast.error("Failed to update the request")
      return false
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
    respondToAppointment,
    markAsPaid,
  }

  return <ScheduleContext.Provider value={value}>{children}</ScheduleContext.Provider>
}