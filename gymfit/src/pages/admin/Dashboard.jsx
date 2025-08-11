"use client"

import { useEffect, useState } from "react"
import { useAuth } from "../../contexts/AuthContext"
import axios from "axios"
import { format, subDays } from "date-fns"
import { BarChart, Calendar, Clock, DollarSign, Dumbbell, ShoppingBag, TrendingUp, Users, Package, CreditCard, UserPlus } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useNavigate } from "react-router-dom"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

const AdminDashboard = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalTrainees: 0,
    totalTrainors: 0,
    totalAppointments: 0,
    totalEquipment: 0,
    totalRevenue: 0,
    monthlyRevenue: 0,
    equipmentStatus: {
      available: 0,
      maintenance: 0,
      outOfOrder: 0,
    },
    activeUsers: 0,
    totalItems: 0,
    lowStockItems: 0,
    pendingPayments: 0,
    pendingSignUps: 0,
  })
  const [recentAppointments, setRecentAppointments] = useState([])
  const [recentUsers, setRecentUsers] = useState([])
  const [maintenanceEquipment, setMaintenanceEquipment] = useState([])
  const [loading, setLoading] = useState(true)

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

      // Fetch sign-up requests
      const signupRequestsResponse = await axios.get("http://localhost:3001/signup-requests")
      const signupRequests = signupRequestsResponse.data

      // Calculate stats
      const trainees = users.filter((user) => user.role === "trainee")
      const trainors = users.filter((user) => user.role === "trainor")
      const paidAppointments = appointments.filter((app) => app.isPaid)
      const totalRevenue = paidAppointments.length * 50 // Assuming ₱50 per session

      // Equipment status
      const availableEquipment = equipment.filter((eq) => eq.status === "available")
      const maintenanceEquipment = equipment.filter((eq) => eq.status === "maintenance")
      const outOfOrderEquipment = equipment.filter((eq) => eq.status === "out_of_order")

      setStats({
        totalUsers: users.length,
        totalTrainees: trainees.length,
        totalTrainors: trainors.length,
        totalAppointments: appointments.length,
        totalEquipment: equipment.length,
        totalRevenue,
        equipmentStatus: {
          available: availableEquipment.length,
          maintenance: maintenanceEquipment.length,
          outOfOrder: outOfOrderEquipment.length,
        },
        activeUsers: users.filter(user => user.status === "active").length,
        totalItems: equipment.length,
        lowStockItems: outOfOrderEquipment.length,
        pendingPayments: appointments.filter(app => !app.isPaid).length,
        pendingSignUps: signupRequests.length,
      })

      // Recent users (last 2 weeks)
      const twoWeeksAgo = subDays(new Date(), 14)
      const recentUsers = users
        .filter(user => new Date(user.createdAt) > twoWeeksAgo)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5)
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
        <h2 className="text-3xl font-bold tracking-tight">Admin Dashboard</h2>
        <p className="text-muted-foreground">Welcome back, {user?.name}! Here's an overview of your gym.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUsers}</div>
            <p className="text-xs text-muted-foreground">
              {stats.activeUsers} active users
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₱{stats.totalRevenue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              {stats.pendingPayments} pending payments
            </p>
          </CardContent>
        </Card>

        <Card onClick={() => navigate("/admin/signup-requests")} className="cursor-pointer hover:bg-muted/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sign-up Requests</CardTitle>
            <UserPlus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingSignUps}</div>
            <p className="text-xs text-muted-foreground">
              Pending account approvals
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
            <Card className="col-span-4">
              <CardHeader>
                <CardTitle>Recent Users</CardTitle>
                <CardDescription>Users registered in the past 2 weeks</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {loading ? (
                    <div className="flex items-center justify-center h-24">
                      <p className="text-sm text-muted-foreground">Loading users...</p>
                    </div>
                  ) : recentUsers.length > 0 ? (
                    recentUsers.map((user) => (
                      <div 
                        key={user.id} 
                        className="flex items-center space-x-4 rounded-md border border-border/70 p-4 transition-colors hover:bg-muted/50 shadow-sm cursor-pointer"
                        onClick={() => navigate(`/admin/users/${user.id}`)}
                      >
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                          <Users className="h-6 w-6 text-primary" />
                        </div>
                        <div className="flex-1 space-y-1">
                          <p className="text-sm font-medium leading-none">{user.name}</p>
                          <div className="flex items-center space-x-2">
                            <Badge variant={user.status === "active" ? "default" : "secondary"} className="capitalize">
                              {user.status}
                            </Badge>
                            <Badge variant="outline" className="capitalize">
                              {user.role}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {format(new Date(user.createdAt), "MMM d, yyyy")}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center justify-center h-24">
                      <p className="text-sm text-muted-foreground">No recent users</p>
                    </div>
                  )}

                  {recentUsers.length > 0 && (
                    <Button className="w-full mt-4" onClick={() => navigate("/admin/users")}>
                      View All Users
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="col-span-3">
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Common tasks and actions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-4">
                  <Button className="w-full" onClick={() => navigate("/admin/users")}>
                    <Users className="mr-2 h-4 w-4" />
                    Manage Users
                  </Button>
                  <Button className="w-full" onClick={() => navigate("/admin/payments")}>
                    <DollarSign className="mr-2 h-4 w-4" />
                    View Payments
                  </Button>
                  <Button className="w-full" onClick={() => navigate("/admin/signup-requests")}>
                    <UserPlus className="mr-2 h-4 w-4" />
                    View Sign-up Requests
                  </Button>
                  <Button className="w-full" onClick={() => navigate("/admin/reports")}>
                    <BarChart className="mr-2 h-4 w-4" />
                    View Reports
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default AdminDashboard
