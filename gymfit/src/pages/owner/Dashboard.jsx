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
import { toast } from "sonner"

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
  const [recentUsers, setRecentUsers] = useState([])
  const [maintenanceEquipment, setMaintenanceEquipment] = useState([])
  const [loading, setLoading] = useState(true)
  const [monthlyStats, setMonthlyStats] = useState({
    newClients: 0,
    completedSessions: 0,
    cancelledSessions: 0,
    declinedSessions: 0,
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
      const trainees = users.filter((user) => user.role === "trainee")
      const trainers = users.filter((user) => user.role === "trainer")
      const paidAppointments = appointments.filter((app) => app.isPaid)
      const totalRevenue = paidAppointments.length * 50 // Assuming ₱50 per session

      // Calculate equipment stats
      const equipmentStatus = {
        available: equipment.filter((item) => item.status === "available").length,
        maintenance: equipment.filter((item) => item.status === "maintenance").length,
        outOfOrder: equipment.filter((item) => item.status === "out_of_order").length,
      }

      // Set maintenance equipment for alerts
      const maintenanceItems = equipment
        .filter((item) => item.status === "maintenance" || item.status === "out_of_order")
        .sort((a, b) => new Date(b.lastMaintenance) - new Date(a.lastMaintenance))
        .slice(0, 3) // Show only top 3 items needing attention

      // Calculate monthly stats
      const now = new Date()
      const firstDayOfMonth = startOfMonth(now)
      const lastDayOfMonth = endOfMonth(now)

      const newTraineesThisMonth = trainees.filter(
        (trainee) => new Date(trainee.createdAt) >= firstDayOfMonth && new Date(trainee.createdAt) <= lastDayOfMonth,
      ).length

      const sessionsThisMonth = appointments.filter(
        (app) => new Date(app.date) >= firstDayOfMonth && new Date(app.date) <= lastDayOfMonth,
      )

      const completedSessions = sessionsThisMonth.filter(
        (app) => new Date(`${app.date}T${app.time}`) < now && app.status !== "cancelled" && app.status !== "declined",
      ).length

      const cancelledSessions = sessionsThisMonth.filter((app) => app.status === "cancelled").length
      const declinedSessions = sessionsThisMonth.filter((app) => app.status === "declined").length

      const paidSessionsThisMonth = sessionsThisMonth.filter((app) => app.isPaid).length
      const monthlyRevenue = paidSessionsThisMonth * 50 // Assuming ₱50 per session

      // Update stats
      setStats({
        totalUsers: users.length,
        totalClients: trainees.length,
        totalTrainers: trainers.length,
        totalAppointments: appointments.length,
        totalEquipment: equipment.length,
        totalRevenue,
        monthlyRevenue,
        equipmentStatus,
      })

      // Set maintenance equipment
      setMaintenanceEquipment(maintenanceItems)

      // Update monthly stats
      setMonthlyStats({
        newClients: newTraineesThisMonth,
        completedSessions,
        cancelledSessions,
        declinedSessions,
        revenue: monthlyRevenue,
      })

      // Set recent users
      setRecentUsers(
        users
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .slice(0, 5),
      )

      setLoading(false)
    } catch (error) {
      console.error("Error fetching dashboard data:", error)
      toast.error("Failed to load dashboard data")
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
                  <div className="h-4 w-4 rounded-full bg-orange-500"></div>
                  <p className="text-sm font-medium">Declined Sessions</p>
                </div>
                <p className="text-sm font-bold">{monthlyStats.declinedSessions}</p>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="h-4 w-4 rounded-full bg-yellow-500"></div>
                  <p className="text-sm font-medium">Revenue</p>
                </div>
                <p className="text-sm font-bold">₱{monthlyStats.revenue.toLocaleString()}</p>
              </div>

              <div className="pt-4">
                <Button variant="default" className="w-full" onClick={() => navigate("/owner/reports")}>
                  <BarChart className="mr-2 h-4 w-4" />
                  View Detailed Reports
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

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
                      <p className="text-xs text-muted-foreground">
                        Last maintenance: {format(new Date(equipment.lastMaintenance), "MMM d, yyyy")}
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

              <div className="flex gap-2">
                {maintenanceEquipment.length > 0 && (
                  <Button variant="default" className="flex-1" onClick={() => navigate("/owner/inventory")}>
                    View All Equipment
                  </Button>
                )}
                <Button variant="outline" className="flex-1" onClick={() => navigate("/owner/inventory?filter=maintenance")}>
                  <Dumbbell className="mr-2 h-4 w-4" />
                  Maintenance
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Recent Members</CardTitle>
            <CardDescription>New members in the last 7 days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentUsers.filter((u) => u.role === "trainee" && new Date(u.createdAt) > subDays(new Date(), 7)).length > 0 ? (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-primary"></div>
                      <p className="text-sm font-medium">
                        {recentUsers.filter((u) => u.role === "trainee" && new Date(u.createdAt) > subDays(new Date(), 7)).length} new members
                      </p>
                    </div>
                    <Badge variant="secondary" className="bg-primary/10 text-primary">Last 7 days</Badge>
                  </div>
                  <div className="space-y-3">
                    {recentUsers
                      .filter((u) => u.role === "trainee" && new Date(u.createdAt) > subDays(new Date(), 7))
                      .slice(0, 4)
                      .map((user) => (
                        <div key={user.id} className="flex items-center space-x-4 rounded-lg border bg-card p-4 transition-colors hover:bg-accent/50">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                            <Users className="h-5 w-5 text-primary" />
                          </div>
                          <div className="flex-1 space-y-1">
                            <p className="text-sm font-medium leading-none">{user.name}</p>
                            <p className="text-sm text-muted-foreground">{user.email}</p>
                            <p className="text-xs text-muted-foreground">
                              Joined {format(new Date(user.createdAt), "MMM d, h:mm a")}
                            </p>
                          </div>
                          <Badge variant="outline" className="bg-background">{format(new Date(user.createdAt), "MMM d")}</Badge>
                        </div>
                      ))}
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center h-32 space-y-2">
                  <Users className="h-8 w-8 text-muted-foreground/50" />
                  <p className="text-sm text-muted-foreground">No new members in the last 7 days</p>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <Button variant="default" className="flex-1" onClick={() => navigate("/owner/members")}>
                  View All Members
                </Button>
                <Button variant="outline" className="flex-1" onClick={() => navigate("/owner/members?filter=recent")}>
                  <Users className="mr-2 h-4 w-4" />
                  Recent
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default OwnerDashboard
