"use client"

import { useEffect, useState } from "react"
import { useAuth } from "../../contexts/AuthContext"
import axios from "axios"
import { format, subDays } from "date-fns"
import { BarChart, Calendar, Clock, DollarSign, Dumbbell, ShoppingBag, TrendingUp, Users } from "lucide-react"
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
    totalClients: 0,
    totalTrainers: 0,
    totalAppointments: 0,
    totalEquipment: 0,
    totalRevenue: 0,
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
      const totalRevenue = paidAppointments.length * 50 // Assuming $50 per session

      // Equipment status
      const availableEquipment = equipment.filter((eq) => eq.status === "available")
      const maintenanceEquipment = equipment.filter((eq) => eq.status === "maintenance")
      const outOfOrderEquipment = equipment.filter((eq) => eq.status === "out_of_order")

      setStats({
        totalUsers: users.length,
        totalClients: clients.length,
        totalTrainers: trainers.length,
        totalAppointments: appointments.length,
        totalEquipment: equipment.length,
        totalRevenue,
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
              {stats.totalClients} clients, {stats.totalTrainers} trainers
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sessions</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalAppointments}</div>
            <p className="text-xs text-muted-foreground">All time booked sessions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Equipment</CardTitle>
            <Dumbbell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalEquipment}</div>
            <p className="text-xs text-muted-foreground">
              {stats.equipmentStatus.available} available, {stats.equipmentStatus.maintenance} in maintenance
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">From paid sessions</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
            <Card className="col-span-4">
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
                    <Button variant="outline" className="w-full" onClick={() => navigate("/admin/payments")}>
                      View All Appointments
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="col-span-3">
              <CardHeader>
                <CardTitle>Recent Users</CardTitle>
                <CardDescription>Latest users registered in your gym</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentUsers.length > 0 ? (
                    recentUsers.map((user) => (
                      <div key={user.id} className="flex items-center space-x-4 rounded-md border p-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                          <Users className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1 space-y-1">
                          <p className="text-sm font-medium leading-none">{user.name}</p>
                          <p className="text-sm text-muted-foreground capitalize">{user.role}</p>
                        </div>
                        <Badge variant="outline">{format(new Date(user.createdAt), "MMM d")}</Badge>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center justify-center h-24">
                      <p className="text-sm text-muted-foreground">No recent users</p>
                    </div>
                  )}

                  {recentUsers.length > 0 && (
                    <Button variant="outline" className="w-full" onClick={() => navigate("/admin/users")}>
                      View All Users
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
            <Card className="col-span-3">
              <CardHeader>
                <CardTitle>Equipment Maintenance</CardTitle>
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
                    <Button variant="outline" className="w-full" onClick={() => navigate("/admin/inventory")}>
                      View All Equipment
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="col-span-4">
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Common tasks and actions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <Button className="w-full" onClick={() => navigate("/admin/users")}>
                    <Users className="mr-2 h-4 w-4" />
                    Manage Users
                  </Button>
                  <Button className="w-full" onClick={() => navigate("/admin/inventory")}>
                    <ShoppingBag className="mr-2 h-4 w-4" />
                    Manage Inventory
                  </Button>
                  <Button className="w-full" onClick={() => navigate("/admin/payments")}>
                    <DollarSign className="mr-2 h-4 w-4" />
                    View Payments
                  </Button>
                  <Button className="w-full" variant="outline">
                    <BarChart className="mr-2 h-4 w-4" />
                    Generate Reports
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Monthly Overview</CardTitle>
              <CardDescription>Revenue and sessions for the current month</CardDescription>
            </CardHeader>
            <CardContent className="pl-2">
              <div className="flex flex-col space-y-8">
                <div className="space-y-2">
                  <div className="flex items-center">
                    <div className="text-2xl font-bold">${(stats.totalRevenue * 0.7).toFixed(0).toLocaleString()}</div>
                    <Badge className="ml-2" variant="outline">
                      <TrendingUp className="mr-1 h-3 w-3" />
                      12%
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">Revenue this month</p>
                </div>

                <div className="h-[200px] w-full">
                  <div className="flex h-full items-end gap-2">
                    {Array.from({ length: 30 }).map((_, i) => {
                      const height = Math.random() * 100
                      return (
                        <div key={i} className="bg-primary/90 rounded-md w-full" style={{ height: `${height}%` }}></div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>User Growth</CardTitle>
                <CardDescription>New users over time</CardDescription>
              </CardHeader>
              <CardContent className="pl-2">
                <div className="h-[200px] w-full">
                  <div className="flex h-full items-end gap-2">
                    {Array.from({ length: 12 }).map((_, i) => {
                      const height = 30 + Math.random() * 70
                      return (
                        <div key={i} className="bg-primary/80 rounded-md w-full" style={{ height: `${height}%` }}></div>
                      )
                    })}
                  </div>
                  <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                    <span>Jan</span>
                    <span>Feb</span>
                    <span>Mar</span>
                    <span>Apr</span>
                    <span>May</span>
                    <span>Jun</span>
                    <span>Jul</span>
                    <span>Aug</span>
                    <span>Sep</span>
                    <span>Oct</span>
                    <span>Nov</span>
                    <span>Dec</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Equipment Status</CardTitle>
                <CardDescription>Current status of gym equipment</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">Available</p>
                      <p className="text-sm text-muted-foreground">Ready to use</p>
                    </div>
                    <div className="flex items-center">
                      <div className="h-4 w-4 rounded-full bg-green-500 mr-2"></div>
                      <span className="font-medium">{stats.equipmentStatus.available}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">Maintenance</p>
                      <p className="text-sm text-muted-foreground">Under repair</p>
                    </div>
                    <div className="flex items-center">
                      <div className="h-4 w-4 rounded-full bg-yellow-500 mr-2"></div>
                      <span className="font-medium">{stats.equipmentStatus.maintenance}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">Out of Order</p>
                      <p className="text-sm text-muted-foreground">Not usable</p>
                    </div>
                    <div className="flex items-center">
                      <div className="h-4 w-4 rounded-full bg-red-500 mr-2"></div>
                      <span className="font-medium">{stats.equipmentStatus.outOfOrder}</span>
                    </div>
                  </div>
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
