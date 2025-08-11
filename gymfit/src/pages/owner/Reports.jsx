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
import { useIsMobile } from "../../hooks/use-mobile"

const OwnerReports = () => {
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
  const isMobile = useIsMobile();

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
      const trainees = users.filter(user => user.role === "trainee" || user.role === "client")
      const usersByRole = trainees.reduce((acc, user) => {
        acc[user.role] = (acc[user.role] || 0) + 1
        return acc
      }, {})

      const userGrowth = lastMonths.map(month => {
        const monthUsers = trainees.filter(user => 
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
          total: trainees.length,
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
            <Check className="mr-1 h-3 w-3 text-green-600" />
            Available
          </Badge>
        )
      case "maintenance":
        return (
          <Badge variant="outline" className="bg-yellow-500/10 text-yellow-500">
            <Wrench className="mr-1 h-3 w-3 text-yellow-600" />
            Maintenance
          </Badge>
        )
      case "out_of_order":
        return (
          <Badge variant="outline" className="bg-red-500/10 text-red-500">
            <AlertTriangle className="mr-1 h-3 w-3 text-red-600" />
            Out of Order
          </Badge>
        )
      default:
        return (
          <Badge variant="outline">
            <Check className="mr-1 h-3 w-3 text-green-600" />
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
      <div className={isMobile ? "flex flex-col gap-2" : "flex justify-between items-center"}>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
          <p className="text-muted-foreground">View and analyze your gym's performance metrics</p>
        </div>
        <div className={isMobile ? "flex flex-col gap-2 w-full" : "flex items-center space-x-4"}>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className={isMobile ? "w-full text-sm h-9" : "w-[180px] text-sm h-9"}>
              <SelectValue placeholder="Select time range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="3m">Last 3 Months</SelectItem>
              <SelectItem value="6m">Last 6 Months</SelectItem>
              <SelectItem value="12m">Last 12 Months</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={fetchReports} variant="outline" className={isMobile ? "w-full h-9 text-sm" : "h-9 text-sm"}>
            Refresh Data
          </Button>
        </div>
      </div>

      <Tabs defaultValue="revenue" className="space-y-4">
        <TabsList>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
          <TabsTrigger value="trainees">Trainees</TabsTrigger>
          <TabsTrigger value="equipment">Equipment</TabsTrigger>
        </TabsList>

        <TabsContent value="revenue">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">₱{reports.revenue.total.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">
                  {reports.revenue.growth > 0 ? "+" : ""}{reports.revenue.growth.toFixed(1)}% from last month
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ₱{reports.revenue.monthly[reports.revenue.monthly.length - 1]?.amount.toLocaleString() || 0}
                </div>
                <p className="text-xs text-muted-foreground">Current month</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Sessions</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {reports.revenue.byTrainer.reduce((sum, trainer) => sum + trainer.sessionCount, 0)}
                </div>
                <p className="text-xs text-muted-foreground">Completed sessions</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Average Session Value</CardTitle>
                <BarChart className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ₱{Math.round(reports.revenue.total / reports.revenue.byTrainer.reduce((sum, trainer) => sum + trainer.sessionCount, 0) || 0)}
                </div>
                <p className="text-xs text-muted-foreground">Per session</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Revenue by Trainer</CardTitle>
                <CardDescription>Revenue generated by each trainer</CardDescription>
              </CardHeader>
              <CardContent>
                {isMobile ? (
                  <div className="space-y-2">
                    {reports.revenue.byTrainer.map((trainer) => (
                      <div key={trainer.trainerId} className="rounded-lg border p-3 bg-white flex flex-col gap-1">
                        <div className="flex justify-between items-center">
                          <span className="font-medium">{trainer.trainerName}</span>
                          <span className="text-xs text-muted-foreground">Sessions: {trainer.sessionCount}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs">Revenue:</span>
                          <span className="font-bold text-green-700">₱{trainer.totalRevenue.toLocaleString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                <ScrollArea className="h-[400px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Trainer</TableHead>
                        <TableHead className="text-right">Sessions</TableHead>
                        <TableHead className="text-right">Revenue</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reports.revenue.byTrainer.map((trainer) => (
                        <TableRow key={trainer.trainerId}>
                          <TableCell>{trainer.trainerName}</TableCell>
                          <TableCell className="text-right">{trainer.sessionCount}</TableCell>
                          <TableCell className="text-right">₱{trainer.totalRevenue.toLocaleString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Monthly Revenue</CardTitle>
                <CardDescription>Revenue trends over time</CardDescription>
              </CardHeader>
              <CardContent>
                {isMobile ? (
                  <div className="space-y-2">
                    {reports.revenue.monthly.map((month) => (
                      <div key={month.month} className="rounded-lg border p-3 bg-white flex flex-col gap-1">
                        <div className="flex justify-between items-center">
                          <span className="font-medium">{format(new Date(month.month + "-01"), "MMMM yyyy")}</span>
                          <span className="font-bold text-green-700">₱{month.amount.toLocaleString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                <ScrollArea className="h-[400px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Month</TableHead>
                        <TableHead className="text-right">Revenue</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reports.revenue.monthly.map((month) => (
                        <TableRow key={month.month}>
                          <TableCell>{format(new Date(month.month + "-01"), "MMMM yyyy")}</TableCell>
                          <TableCell className="text-right">₱{month.amount.toLocaleString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="trainees">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Trainees</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{reports.users.total}</div>
                <p className="text-xs text-muted-foreground">Active trainees</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">New Trainees</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {reports.users.growth[reports.users.growth.length - 1]?.count || 0}
                </div>
                <p className="text-xs text-muted-foreground">This month</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Sessions</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {reports.revenue.byTrainer.reduce((sum, trainer) => sum + trainer.sessionCount, 0)}
                </div>
                <p className="text-xs text-muted-foreground">Total sessions</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Trainee Growth</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {reports.users.growth.length > 1
                    ? reports.users.growth[reports.users.growth.length - 2].count === 0
                      ? "N/A"
                      : (
                    ((reports.users.growth[reports.users.growth.length - 1].count - 
                      reports.users.growth[reports.users.growth.length - 2].count) / 
                            reports.users.growth[reports.users.growth.length - 2].count *
                            100
                          ).toFixed(1) + "%"
                        )
                    : "0%"}
                </div>
                <p className="text-xs text-muted-foreground">From last month</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Trainee Growth</CardTitle>
              <CardDescription>New trainees over time</CardDescription>
            </CardHeader>
            <CardContent>
              {isMobile ? (
                <div className="space-y-2">
                  {reports.users.growth.map((month, index) => (
                    <div key={month.month} className="rounded-lg border p-3 bg-white flex flex-col gap-1">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">{format(new Date(month.month + "-01"), "MMMM yyyy")}</span>
                        <span className="font-bold">{month.count} new</span>
                        <span className="text-xs text-muted-foreground">Total: {reports.users.growth.slice(0, index + 1).reduce((sum, m) => sum + m.count, 0)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
              <ScrollArea className="h-[400px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Month</TableHead>
                      <TableHead className="text-right">New Trainees</TableHead>
                      <TableHead className="text-right">Total Trainees</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reports.users.growth.map((month, index) => (
                      <TableRow key={month.month}>
                        <TableCell>{format(new Date(month.month + "-01"), "MMMM yyyy")}</TableCell>
                        <TableCell className="text-right">{month.count}</TableCell>
                          <TableCell className="text-right">{reports.users.growth.slice(0, index + 1).reduce((sum, m) => sum + m.count, 0)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="equipment">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Equipment</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {Object.values(reports.equipment.status).reduce((sum, count) => sum + count, 0)}
                </div>
                <p className="text-xs text-muted-foreground">All equipment</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Available</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{reports.equipment.status.available || 0}</div>
                <p className="text-xs text-muted-foreground">Ready to use</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">In Maintenance</CardTitle>
                <Wrench className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{reports.equipment.status.maintenance || 0}</div>
                <p className="text-xs text-muted-foreground">Under repair</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Out of Order</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{reports.equipment.status.out_of_order || 0}</div>
                <p className="text-xs text-muted-foreground">Needs replacement</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Recent Maintenance Logs</CardTitle>
              <CardDescription>Latest equipment maintenance activities</CardDescription>
            </CardHeader>
            <CardContent>
              {isMobile ? (
                <div className="space-y-2">
                  {reports.equipment.maintenance.map((log) => (
                    <div key={log.id} className="rounded-lg border p-3 bg-white flex flex-col gap-1">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">{log.equipmentName}</span>
                        <span>{getStatusBadge(log.equipmentStatus)}</span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span>{format(new Date(log.timestamp), "MMM d, yyyy")}</span>
                        <span className="truncate">{log.description}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
              <div className="table-container">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Equipment</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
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
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default OwnerReports 