"use client"

import { useEffect, useState } from "react"
import { useAuth } from "../../contexts/AuthContext"
import axios from "axios"
import { format, subDays, startOfMonth, endOfMonth } from "date-fns"
import { BarChart, Calendar, Clock, Dumbbell, ShoppingBag, TrendingUp, Users, DollarSign, Activity } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useNavigate } from "react-router-dom"

const OwnerDashboard = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalClients: 0,
    totalTrainers: 0,
    totalAppointments: 0,
    totalEquipment: 0,
    totalRevenue: 0,
    monthlyRevenue: 0,
    equipmentStatus: {
      available: 0,
      maintenance: 0,
      outOfOrder: 0,
    },
  })
  const [recentAppointments, setRecentAppointments] = useState([])
  const [recentUsers, setRecentUsers] = useState([])
  const [maintenanceEquipment, setMaintenanceEquipment] = useState([])
  const [loading, setLoading] = useState(true)
  const [monthlyStats, setMonthlyStats] = useState({
    newClients: 0,
    completedSessions: 0,
    cancelledSessions: 0,
    revenue: 0,
  })

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)

      // Fetch users
      const usersResponse = await axios.get("http://localhost:3001/users")
      const users = usersResponse.data

      // Fetch appointments
      const appointmentsResponse = await axios.get("http://localhost:3001/appointments")
      const appointments = appointmentsResponse.data

      // Fetch equipment
      const equipmentResponse = await axios.get("http://localhost:3001/equipment")
      const equipment = equipmentResponse.data

      // Calculate stats
      const clients = users.filter((user) => user.role === "client")
      const trainers = users.filter((user) => user.role === "trainer")
      const paidAppointments = appointments.filter((app) => app.isPaid)
      const totalRevenue = paidAppointments.length * 50 // Assuming ₱50 per session

      // Equipment status
      const availableEquipment = equipment.filter((eq) => eq.status === "available")
      const maintenanceEquipment = equipment.filter((eq) => eq.status === "maintenance")
      const outOfOrderEquipment = equipment.filter((eq) => eq.status === "out_of_order")

      // Calculate monthly stats
      const now = new Date()
      const firstDayOfMonth = startOfMonth(now)
      const lastDayOfMonth = endOfMonth(now)

      const newClientsThisMonth = clients.filter(
        (client) => new Date(client.createdAt) >= firstDayOfMonth && new Date(client.createdAt) <= lastDayOfMonth,
      ).length

      const sessionsThisMonth = appointments.filter(
        (app) => new Date(app.date) >= firstDayOfMonth && new Date(app.date) <= lastDayOfMonth,
      )

      const completedSessions = sessionsThisMonth.filter(
        (app) => new Date(`${app.date}T${app.time}`) < now && app.status !== "cancelled",
      ).length

      const cancelledSessions = sessionsThisMonth.filter((app) => app.status === "cancelled").length

      const paidSessionsThisMonth = sessionsThisMonth.filter((app) => app.isPaid).length
      const monthlyRevenue = paidSessionsThisMonth * 50 // Assuming ₱50 per session

      setMonthlyStats({
        newClients: newClientsThisMonth,
        completedSessions,
        cancelledSessions,
        revenue: monthlyRevenue,
      })

      setStats({
        totalUsers: users.length,
        totalClients: clients.length,
        totalTrainers: trainers.length,
        totalAppointments: appointments.length,
        totalEquipment: equipment.length,
        totalRevenue,
        monthlyRevenue,
        equipmentStatus: {
          available: availableEquipment.length,
          maintenance: maintenanceEquipment.length,
          outOfOrder: outOfOrderEquipment.length,
        },
      })

      // Recent appointments (last 7 days)
      const sevenDaysAgo = subDays(new Date(), 7)
      const recentApps = appointments
        .filter((app) => new Date(app.createdAt) > sevenDaysAgo)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5)

      // Fetch client and trainer details for appointments
      const appointmentsWithDetails = await Promise.all(
        recentApps.map(async (app) => {
          const clientResponse = await axios.get(`http://localhost:3001/users/${app.clientId}`)
          const trainerResponse = await axios.get(`http://localhost:3001/users/${app.trainerId}`)
          return {
            ...app,
            client: clientResponse.data,
            trainer: trainerResponse.data,
          }
        }),
      )

      setRecentAppointments(appointmentsWithDetails)

      // Recent users
      const recentUsers = users.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5)
      setRecentUsers(recentUsers)

      // Equipment in maintenance
      setMaintenanceEquipment([...maintenanceEquipment, ...outOfOrderEquipment].slice(0, 5))
    } catch (error) {
      console.error("Error fetching dashboard data:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Owner Dashboard</h2>
        <p className="text-muted-foreground">Welcome back, {user?.name}! Here's an overview of your gym business.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-gradient-to-br from-primary/5 to-primary/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₱{stats.monthlyRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Current month earnings</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Members</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalClients}</div>
            <p className="text-xs text-muted-foreground">{monthlyStats.newClients} new this month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Equipment Status</CardTitle>
            <Dumbbell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalEquipment}</div>
            <p className="text-xs text-muted-foreground">
              {stats.equipmentStatus.maintenance + stats.equipmentStatus.outOfOrder} need attention
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₱{stats.totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">All time earnings</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Monthly Performance</CardTitle>
            <CardDescription>Current month statistics</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="h-4 w-4 rounded-full bg-primary"></div>
                  <p className="text-sm font-medium">New Members</p>
                </div>
                <p className="text-sm font-bold">{monthlyStats.newClients}</p>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="h-4 w-4 rounded-full bg-green-500"></div>
                  <p className="text-sm font-medium">Completed Sessions</p>
                </div>
                <p className="text-sm font-bold">{monthlyStats.completedSessions}</p>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="h-4 w-4 rounded-full bg-red-500"></div>
                  <p className="text-sm font-medium">Cancelled Sessions</p>
                </div>
                <p className="text-sm font-bold">{monthlyStats.cancelledSessions}</p>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="h-4 w-4 rounded-full bg-yellow-500"></div>
                  <p className="text-sm font-medium">Revenue</p>
                </div>
                <p className="text-sm font-bold">₱{monthlyStats.revenue.toLocaleString()}</p>
              </div>

              <div className="pt-4">
                <Button variant="outline" className="w-full" onClick={() => navigate("/owner/reports")}>
                  <BarChart className="mr-2 h-4 w-4" />
                  View Detailed Reports
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Appointments</CardTitle>
            <CardDescription>Latest sessions booked in your gym</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentAppointments.length > 0 ? (
                recentAppointments.map((appointment) => (
                  <div key={appointment.id} className="flex items-center space-x-4 rounded-md border p-4">
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {appointment.client.name} with {appointment.trainer.name}
                      </p>
                      <div className="flex items-center text-sm text-muted-foreground">
                        <Calendar className="mr-1 h-4 w-4" />
                        {format(new Date(appointment.date), "MMMM d, yyyy")}
                        <Clock className="ml-2 mr-1 h-4 w-4" />
                        {format(new Date(`2000-01-01T${appointment.time}`), "h:mm a")}
                      </div>
                    </div>
                    <Badge variant={appointment.isPaid ? "outline" : "secondary"}>
                      {appointment.isPaid ? "Paid" : "Unpaid"}
                    </Badge>
                  </div>
                ))
              ) : (
                <div className="flex items-center justify-center h-24">
                  <p className="text-sm text-muted-foreground">No recent appointments</p>
                </div>
              )}

              {recentAppointments.length > 0 && (
                <Button variant="outline" className="w-full" onClick={() => navigate("/owner/appointments")}>
                  View All Appointments
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Equipment Alerts</CardTitle>
            <CardDescription>Equipment that needs attention</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {maintenanceEquipment.length > 0 ? (
                maintenanceEquipment.map((equipment) => (
                  <div key={equipment.id} className="flex items-center space-x-4 rounded-md border p-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                      <Dumbbell className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium leading-none">{equipment.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {equipment.brand} {equipment.model}
                      </p>
                    </div>
                    <Badge variant={equipment.status === "out_of_order" ? "destructive" : "secondary"}>
                      {equipment.status === "out_of_order" ? "Out of Order" : "Maintenance"}
                    </Badge>
                  </div>
                ))
              ) : (
                <div className="flex items-center justify-center h-24">
                  <p className="text-sm text-muted-foreground">No equipment in maintenance</p>
                </div>
              )}

              {maintenanceEquipment.length > 0 && (
                <Button variant="outline" className="w-full" onClick={() => navigate("/owner/inventory")}>
                  View All Equipment
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Recent Members</CardTitle>
            <CardDescription>Latest users registered in your gym</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentUsers.filter((u) => u.role === "client").length > 0 ? (
                recentUsers
                  .filter((u) => u.role === "client")
                  .slice(0, 4)
                  .map((user) => (
                    <div key={user.id} className="flex items-center space-x-4 rounded-md border p-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                        <Users className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1 space-y-1">
                        <p className="text-sm font-medium leading-none">{user.name}</p>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                      </div>
                      <Badge variant="outline">{format(new Date(user.createdAt), "MMM d")}</Badge>
                    </div>
                  ))
              ) : (
                <div className="flex items-center justify-center h-24">
                  <p className="text-sm text-muted-foreground">No recent members</p>
                </div>
              )}

              {recentUsers.filter((u) => u.role === "client").length > 0 && (
                <Button variant="outline" className="w-full" onClick={() => navigate("/owner/members")}>
                  View All Members
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks and actions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4">
              <Button className="w-full justify-start" onClick={() => navigate("/owner/members")}>
                <Users className="mr-2 h-4 w-4" />
                Manage Members
              </Button>

              <Button className="w-full justify-start" onClick={() => navigate("/owner/staff")}>
                <Users className="mr-2 h-4 w-4" />
                Manage Staff
              </Button>

              <Button className="w-full justify-start" onClick={() => navigate("/owner/inventory")}>
                <ShoppingBag className="mr-2 h-4 w-4" />
                Manage Inventory
              </Button>

              <Button className="w-full justify-start" onClick={() => navigate("/owner/payments")}>
                <DollarSign className="mr-2 h-4 w-4" />
                View Payments
              </Button>

              <Button className="w-full justify-start" onClick={() => navigate("/owner/reports")}>
                <BarChart className="mr-2 h-4 w-4" />
                Generate Reports
              </Button>

              <Button className="w-full justify-start" variant="outline">
                <Activity className="mr-2 h-4 w-4" />
                Business Analytics
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default OwnerDashboard
