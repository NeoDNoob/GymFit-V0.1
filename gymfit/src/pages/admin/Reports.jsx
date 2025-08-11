"use client"

import { useState, useEffect } from "react"
import { useAuth } from "../../contexts/AuthContext"
import axios from "axios"
import { format, subMonths } from "date-fns"
import { BarChart, LineChart, PieChart, TrendingUp, Users, DollarSign, Package, Wrench, Check, AlertTriangle } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

const AdminReports = () => {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState("6m")
  const [reports, setReports] = useState({
    revenue: {
      monthly: [],
      total: 0,
      byTrainer: [],
      growth: 0,
    },
    users: {
      total: 0,
      byRole: {},
      growth: [],
    },
    equipment: {
      status: {},
      maintenance: [],
    },
  })

  useEffect(() => {
    fetchReports()
  }, [timeRange])

  const fetchReports = async () => {
    try {
      setLoading(true)
      const [usersResponse, appointmentsResponse, equipmentResponse] = await Promise.all([
        axios.get("http://localhost:3001/users"),
        axios.get("http://localhost:3001/appointments"),
        axios.get("http://localhost:3001/equipment"),
      ])

      const users = usersResponse.data
      const appointments = appointmentsResponse.data
      const equipment = equipmentResponse.data

      // Calculate revenue reports
      const paidAppointments = appointments.filter(app => app.isPaid)
      const monthlyRevenue = {}
      const months = timeRange === "6m" ? 6 : timeRange === "3m" ? 3 : 12
      const lastMonths = Array.from({ length: months }, (_, i) => {
        const date = subMonths(new Date(), i)
        return format(date, 'yyyy-MM')
      }).reverse()

      // Calculate monthly revenue
      lastMonths.forEach(month => {
        const monthAppointments = paidAppointments.filter(app => 
          format(new Date(app.date), 'yyyy-MM') === month
        )
        monthlyRevenue[month] = monthAppointments.reduce((sum, app) => sum + (app.payment?.amount || 50), 0)
      })

      // Calculate revenue growth
      const currentMonth = monthlyRevenue[lastMonths[lastMonths.length - 1]]
      const previousMonth = monthlyRevenue[lastMonths[lastMonths.length - 2]]
      const growth = previousMonth ? ((currentMonth - previousMonth) / previousMonth) * 100 : 0

      // Calculate revenue by trainer
      const trainers = users.filter(user => user.role === "trainor")
      const revenueByTrainer = trainers.map(trainer => {
        const trainerAppointments = paidAppointments.filter(app => app.trainerId === trainer.id)
        const totalRevenue = trainerAppointments.reduce((sum, app) => sum + (app.payment?.amount || 50), 0)
        return {
          trainerId: trainer.id,
          trainerName: trainer.name,
          totalRevenue,
          sessionCount: trainerAppointments.length,
        }
      }).sort((a, b) => b.totalRevenue - a.totalRevenue)

      // Calculate user reports
      const usersByRole = users.reduce((acc, user) => {
        acc[user.role] = (acc[user.role] || 0) + 1
        return acc
      }, {})

      const userGrowth = lastMonths.map(month => {
        const monthUsers = users.filter(user => 
          format(new Date(user.createdAt), 'yyyy-MM') === month
        )
        return {
          month,
          count: monthUsers.length,
        }
      })

      // Calculate equipment reports
      const equipmentStatus = equipment.reduce((acc, eq) => {
        acc[eq.status] = (acc[eq.status] || 0) + 1
        return acc
      }, {})

      const maintenanceLogs = equipment
        .filter(eq => eq.maintenanceLogs?.length > 0)
        .flatMap(eq => 
          eq.maintenanceLogs.map(log => ({
            ...log,
            equipmentName: eq.name,
            equipmentStatus: eq.status
          }))
        )
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, 10)

      setReports({
        revenue: {
          monthly: Object.entries(monthlyRevenue).map(([month, amount]) => ({
            month,
            amount,
          })),
          total: paidAppointments.reduce((sum, app) => sum + (app.payment?.amount || 50), 0),
          byTrainer: revenueByTrainer,
          growth,
        },
        users: {
          total: users.length,
          byRole: usersByRole,
          growth: userGrowth,
        },
        equipment: {
          status: equipmentStatus,
          maintenance: maintenanceLogs,
        },
      })
    } catch (error) {
      console.error("Error fetching reports:", error)
      toast.error("Failed to load reports")
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case "available":
        return (
          <Badge variant="outline" className="bg-green-500/10 text-green-500">
            <Check className="mr-1 h-3 w-3" />
            Available
          </Badge>
        )
      case "maintenance":
        return (
          <Badge variant="outline" className="bg-yellow-500/10 text-yellow-500">
            <Wrench className="mr-1 h-3 w-3" />
            Maintenance
          </Badge>
        )
      case "out_of_order":
        return (
          <Badge variant="outline" className="bg-red-500/10 text-red-500">
            <AlertTriangle className="mr-1 h-3 w-3" />
            Out of Order
          </Badge>
        )
      default:
        return (
          <Badge variant="outline">
            <Check className="mr-1 h-3 w-3" />
            {status}
          </Badge>
        )
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
          <p className="text-muted-foreground">View and analyze your gym's performance metrics</p>
        </div>
        <div className="flex items-center space-x-4">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select time range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="3m">Last 3 Months</SelectItem>
              <SelectItem value="6m">Last 6 Months</SelectItem>
              <SelectItem value="12m">Last 12 Months</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={fetchReports} variant="outline">
            Refresh Data
          </Button>
        </div>
      </div>

      <Tabs defaultValue="revenue" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="revenue" className="flex items-center gap-2">
            <DollarSign className="h-4 w-4" />
            Revenue
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Users
          </TabsTrigger>
          <TabsTrigger value="equipment" className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Equipment
          </TabsTrigger>
        </TabsList>

        <TabsContent value="revenue" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">₱{reports.revenue.total.toLocaleString()}</div>
                <div className="flex items-center pt-1">
                  <TrendingUp className={`h-4 w-4 ${reports.revenue.growth >= 0 ? 'text-green-500' : 'text-red-500'}`} />
                  <span className={`text-sm ${reports.revenue.growth >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {reports.revenue.growth >= 0 ? '+' : ''}{reports.revenue.growth.toFixed(1)}%
                  </span>
                  <span className="text-sm text-muted-foreground ml-1">vs last month</span>
                </div>
              </CardContent>
              <CardFooter>
                <p className="text-xs text-muted-foreground">
                  From {reports.revenue.byTrainer.reduce((sum, trainer) => sum + trainer.sessionCount, 0)} paid sessions
                </p>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Monthly Revenue</CardTitle>
                <CardDescription>Revenue breakdown by month</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Month</TableHead>
                        <TableHead className="text-right">Revenue</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reports.revenue.monthly.map(({ month, amount }) => (
                        <TableRow key={month}>
                          <TableCell className="font-medium">{format(new Date(month), 'MMMM yyyy')}</TableCell>
                          <TableCell className="text-right">₱{amount.toLocaleString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>

            <Card className="col-span-2">
              <CardHeader>
                <CardTitle>Trainer Performance</CardTitle>
                <CardDescription>Revenue and sessions by trainer</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Trainer</TableHead>
                        <TableHead className="text-right">Sessions</TableHead>
                        <TableHead className="text-right">Revenue</TableHead>
                        <TableHead className="w-[100px]">Progress</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reports.revenue.byTrainer.map((trainer) => {
                        const maxRevenue = Math.max(...reports.revenue.byTrainer.map(t => t.totalRevenue))
                        const progress = (trainer.totalRevenue / maxRevenue) * 100
                        return (
                          <TableRow key={trainer.trainerId}>
                            <TableCell className="font-medium">{trainer.trainerName}</TableCell>
                            <TableCell className="text-right">{trainer.sessionCount}</TableCell>
                            <TableCell className="text-right">₱{trainer.totalRevenue.toLocaleString()}</TableCell>
                            <TableCell>
                              <Progress value={progress} className="h-2" />
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{reports.users.total}</div>
                <p className="text-xs text-muted-foreground">
                  Active users in the system
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>User Distribution</CardTitle>
                <CardDescription>Users by role</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Role</TableHead>
                        <TableHead className="text-right">Count</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {Object.entries(reports.users.byRole).map(([role, count]) => (
                        <TableRow key={role}>
                          <TableCell className="capitalize">{role}</TableCell>
                          <TableCell className="text-right">{count}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>User Growth</CardTitle>
                <CardDescription>New users per month</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Month</TableHead>
                        <TableHead className="text-right">New Users</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reports.users.growth.map(({ month, count }) => (
                        <TableRow key={month}>
                          <TableCell className="font-medium">{format(new Date(month), 'MMMM yyyy')}</TableCell>
                          <TableCell className="text-right">{count}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="equipment" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Equipment Status</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Count</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {Object.entries(reports.equipment.status).map(([status, count]) => (
                        <TableRow key={status}>
                          <TableCell className="capitalize">{status.replace('_', ' ')}</TableCell>
                          <TableCell className="text-right">{count}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>

            <Card className="col-span-2">
              <CardHeader>
                <CardTitle>Recent Maintenance Logs</CardTitle>
                <CardDescription>Latest equipment maintenance activities</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="table-container mr-4">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[200px]">Equipment</TableHead>
                        <TableHead className="w-[150px]">Status</TableHead>
                        <TableHead className="w-[150px]">Date</TableHead>
                        <TableHead>Notes</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="table-body">
                      {reports.equipment.maintenance.map((log) => (
                        <TableRow key={log.id}>
                          <TableCell>{log.equipmentName}</TableCell>
                          <TableCell>{getStatusBadge(log.equipmentStatus)}</TableCell>
                          <TableCell>{format(new Date(log.timestamp), "MMM d, yyyy")}</TableCell>
                          <TableCell>{log.description}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default AdminReports 