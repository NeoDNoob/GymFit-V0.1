"use client"

import { Label } from "@/components/ui/label"

import { useState, useEffect } from "react"
import { useAuth } from "../../contexts/AuthContext"
import axios from "axios"
import { format, startOfMonth, endOfMonth } from "date-fns"
import { Check, CreditCard, DollarSign, Download, MoreHorizontal, Search, X, BarChart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"

const OwnerPayments = () => {
  const { user } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [filteredAppointments, setFilteredAppointments] = useState([])
  const [searchQuery, setSearchQuery] = useState("")
  const [paymentStatus, setPaymentStatus] = useState("all")
  const [dateRange, setDateRange] = useState("all")
  const [loading, setLoading] = useState(true)
  const [markAsPaidDialog, setMarkAsPaidDialog] = useState(false)
  const [addPaymentDialog, setAddPaymentDialog] = useState(false)
  const [selectedAppointment, setSelectedAppointment] = useState(null)
  const [clients, setClients] = useState([])
  const [trainers, setTrainers] = useState([])
  const [stats, setStats] = useState({
    totalRevenue: 0,
    monthlyRevenue: 0,
    paidSessions: 0,
    unpaidSessions: 0,
    totalSessions: 0,
  })
  const [paymentData, setPaymentData] = useState({
    clientId: "",
    trainerId: "",
    date: format(new Date(), "yyyy-MM-dd"),
    amount: "50",
    paymentMethod: "cash",
    notes: "",
  })

  useEffect(() => {
    fetchAppointments()
    fetchUsers()
  }, [])

  useEffect(() => {
    filterAppointments()
  }, [appointments, searchQuery, paymentStatus, dateRange])

  const fetchAppointments = async () => {
    try {
      setLoading(true)
      const response = await axios.get("http://localhost:3001/appointments")
      setAppointments(response.data)
    } catch (error) {
      console.error("Error fetching appointments:", error)
      toast.error("Failed to load appointments")
    } finally {
      setLoading(false)
    }
  }

  const fetchUsers = async () => {
    try {
      const clientsResponse = await axios.get("http://localhost:3001/users?role=client")
      const trainersResponse = await axios.get("http://localhost:3001/users?role=trainer")
      setClients(clientsResponse.data)
      setTrainers(trainersResponse.data)
    } catch (error) {
      console.error("Error fetching users:", error)
    }
  }

  const filterAppointments = () => {
    let filtered = [...appointments]

    // Filter by payment status
    if (paymentStatus === "paid") {
      filtered = filtered.filter((app) => app.isPaid)
    } else if (paymentStatus === "unpaid") {
      filtered = filtered.filter((app) => !app.isPaid)
    }

    // Filter by date range
    const today = new Date()
    if (dateRange === "today") {
      filtered = filtered.filter((app) => {
        const appDate = new Date(app.date)
        return (
          appDate.getDate() === today.getDate() &&
          appDate.getMonth() === today.getMonth() &&
          appDate.getFullYear() === today.getFullYear()
        )
      })
    } else if (dateRange === "week") {
      const weekAgo = new Date(today)
      weekAgo.setDate(weekAgo.getDate() - 7)
      filtered = filtered.filter((app) => new Date(app.date) >= weekAgo)
    } else if (dateRange === "month") {
      const monthAgo = new Date(today)
      monthAgo.setMonth(monthAgo.getMonth() - 1)
      filtered = filtered.filter((app) => new Date(app.date) >= monthAgo)
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter((app) => {
        const client = clients.find((c) => c.id === app.clientId)
        const trainer = trainers.find((t) => t.id === app.trainerId)
        return (
          (client && client.name.toLowerCase().includes(query)) ||
          (trainer && trainer.name.toLowerCase().includes(query)) ||
          app.date.includes(query)
        )
      })
    }

    setFilteredAppointments(filtered)

    // Calculate stats
    const paidSessions = filtered.filter((app) => app.isPaid).length
    const unpaidSessions = filtered.filter((app) => !app.isPaid).length
    const totalRevenue = paidSessions * 50 // Assuming ₱50 per session

    // Calculate monthly revenue
    const firstDayOfMonth = startOfMonth(today)
    const lastDayOfMonth = endOfMonth(today)
    const sessionsThisMonth = appointments.filter(
      (app) => new Date(app.date) >= firstDayOfMonth && new Date(app.date) <= lastDayOfMonth && app.isPaid,
    )
    const monthlyRevenue = sessionsThisMonth.length * 50 // Assuming ₱50 per session

    setStats({
      totalRevenue,
      monthlyRevenue,
      paidSessions,
      unpaidSessions,
      totalSessions: filtered.length,
    })
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setPaymentData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSelectChange = (name, value) => {
    setPaymentData((prev) => ({ ...prev, [name]: value }))
  }

  const handleMarkAsPaid = async () => {
    if (!selectedAppointment) return

    try {
      setLoading(true)

      const response = await axios.patch(`http://localhost:3001/appointments/${selectedAppointment.id}`, {
        isPaid: true,
        paidAt: new Date().toISOString(),
      })

      setAppointments(appointments.map((app) => (app.id === selectedAppointment.id ? response.data : app)))

      setMarkAsPaidDialog(false)
      setSelectedAppointment(null)
      toast.success("Payment marked as completed")
    } catch (error) {
      console.error("Error marking payment:", error)
      toast.error("Failed to update payment status")
    } finally {
      setLoading(false)
    }
  }

  const handleAddPayment = async () => {
    try {
      setLoading(true)

      // Create a new appointment with payment
      const newAppointment = {
        clientId: paymentData.clientId,
        trainerId: paymentData.trainerId,
        date: paymentData.date,
        time: "12:00:00", // Default time
        type: "Personal Training",
        status: "completed",
        isPaid: true,
        paidAt: new Date().toISOString(),
        paymentMethod: paymentData.paymentMethod,
        notes: paymentData.notes,
        createdAt: new Date().toISOString(),
      }

      const response = await axios.post("http://localhost:3001/appointments", newAppointment)

      setAppointments([...appointments, response.data])
      setAddPaymentDialog(false)
      resetPaymentForm()
      toast.success("Payment added successfully")
    } catch (error) {
      console.error("Error adding payment:", error)
      toast.error("Failed to add payment")
    } finally {
      setLoading(false)
    }
  }

  const openMarkAsPaidDialog = (appointment) => {
    setSelectedAppointment(appointment)
    setMarkAsPaidDialog(true)
  }

  const resetPaymentForm = () => {
    setPaymentData({
      clientId: "",
      trainerId: "",
      date: format(new Date(), "yyyy-MM-dd"),
      amount: "50",
      paymentMethod: "cash",
      notes: "",
    })
  }

  const getClientName = (clientId) => {
    const client = clients.find((c) => c.id === clientId)
    return client ? client.name : "Unknown Client"
  }

  const getTrainerName = (trainerId) => {
    const trainer = trainers.find((t) => t.id === trainerId)
    return trainer ? trainer.name : "Unknown Trainer"
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Payment Management</h2>
        <p className="text-muted-foreground">Track and manage payments for training sessions.</p>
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
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₱{stats.totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">All time earnings</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Paid Sessions</CardTitle>
            <Check className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.paidSessions}</div>
            <p className="text-xs text-muted-foreground">
              {stats.totalSessions > 0
                ? `${Math.round((stats.paidSessions / stats.totalSessions) * 100)}% of total`
                : "No sessions"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unpaid Sessions</CardTitle>
            <X className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.unpaidSessions}</div>
            <p className="text-xs text-muted-foreground">Awaiting payment</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search by client or trainer..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={paymentStatus} onValueChange={setPaymentStatus}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Payment status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Payments</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="unpaid">Unpaid</SelectItem>
            </SelectContent>
          </Select>
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Date range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Time</SelectItem>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="week">Last 7 Days</SelectItem>
              <SelectItem value="month">Last 30 Days</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.print()}>
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
          <Button onClick={() => setAddPaymentDialog(true)}>
            <DollarSign className="mr-2 h-4 w-4" />
            Add Payment
          </Button>
        </div>
      </div>

      <Tabs defaultValue="all" className="space-y-4">
        <TabsList>
          <TabsTrigger value="all">All Payments</TabsTrigger>
          <TabsTrigger value="paid">Paid</TabsTrigger>
          <TabsTrigger value="unpaid">Unpaid</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <Card>
            <CardHeader>
              <CardTitle>All Sessions</CardTitle>
              <CardDescription>View all sessions and their payment status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <div className="grid grid-cols-12 p-4 font-medium border-b">
                  <div className="col-span-3">Client</div>
                  <div className="col-span-3">Trainer</div>
                  <div className="col-span-2">Date & Time</div>
                  <div className="col-span-2">Amount</div>
                  <div className="col-span-1">Status</div>
                  <div className="col-span-1 text-right">Actions</div>
                </div>
                <div className="divide-y">
                  {filteredAppointments.length > 0 ? (
                    filteredAppointments.map((appointment) => (
                      <div key={appointment.id} className="grid grid-cols-12 p-4 items-center">
                        <div className="col-span-3 text-sm font-medium">{getClientName(appointment.clientId)}</div>
                        <div className="col-span-3 text-sm">{getTrainerName(appointment.trainerId)}</div>
                        <div className="col-span-2 text-sm">
                          {format(new Date(appointment.date), "MMM d, yyyy")}
                          <br />
                          {format(new Date(`2000-01-01T${appointment.time}`), "h:mm a")}
                        </div>
                        <div className="col-span-2 text-sm font-medium">₱50.00</div>
                        <div className="col-span-1">
                          {appointment.isPaid ? (
                            <Badge variant="outline" className="bg-green-500/10 text-green-500">
                              Paid
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-yellow-500/10 text-yellow-500">
                              Unpaid
                            </Badge>
                          )}
                        </div>
                        <div className="col-span-1 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              {!appointment.isPaid && (
                                <DropdownMenuItem onClick={() => openMarkAsPaidDialog(appointment)}>
                                  <Check className="mr-2 h-4 w-4" />
                                  Mark as Paid
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem>
                                <CreditCard className="mr-2 h-4 w-4" />
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Download className="mr-2 h-4 w-4" />
                                Download Receipt
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center justify-center h-24">
                      <p className="text-sm text-muted-foreground">No sessions found</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="paid">
          <Card>
            <CardHeader>
              <CardTitle>Paid Sessions</CardTitle>
              <CardDescription>View all paid sessions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <div className="grid grid-cols-12 p-4 font-medium border-b">
                  <div className="col-span-3">Client</div>
                  <div className="col-span-3">Trainer</div>
                  <div className="col-span-2">Date & Time</div>
                  <div className="col-span-2">Amount</div>
                  <div className="col-span-2">Payment Date</div>
                </div>
                <div className="divide-y">
                  {filteredAppointments.filter((app) => app.isPaid).length > 0 ? (
                    filteredAppointments
                      .filter((app) => app.isPaid)
                      .map((appointment) => (
                        <div key={appointment.id} className="grid grid-cols-12 p-4 items-center">
                          <div className="col-span-3 text-sm font-medium">{getClientName(appointment.clientId)}</div>
                          <div className="col-span-3 text-sm">{getTrainerName(appointment.trainerId)}</div>
                          <div className="col-span-2 text-sm">
                            {format(new Date(appointment.date), "MMM d, yyyy")}
                            <br />
                            {format(new Date(`2000-01-01T${appointment.time}`), "h:mm a")}
                          </div>
                          <div className="col-span-2 text-sm font-medium">₱50.00</div>
                          <div className="col-span-2 text-sm">
                            {appointment.paidAt ? format(new Date(appointment.paidAt), "MMM d, yyyy") : "N/A"}
                          </div>
                        </div>
                      ))
                  ) : (
                    <div className="flex items-center justify-center h-24">
                      <p className="text-sm text-muted-foreground">No paid sessions found</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="unpaid">
          <Card>
            <CardHeader>
              <CardTitle>Unpaid Sessions</CardTitle>
              <CardDescription>View all unpaid sessions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <div className="grid grid-cols-12 p-4 font-medium border-b">
                  <div className="col-span-3">Client</div>
                  <div className="col-span-3">Trainer</div>
                  <div className="col-span-2">Date & Time</div>
                  <div className="col-span-2">Amount</div>
                  <div className="col-span-1">Status</div>
                  <div className="col-span-1 text-right">Actions</div>
                </div>
                <div className="divide-y">
                  {filteredAppointments.filter((app) => !app.isPaid).length > 0 ? (
                    filteredAppointments
                      .filter((app) => !app.isPaid)
                      .map((appointment) => (
                        <div key={appointment.id} className="grid grid-cols-12 p-4 items-center">
                          <div className="col-span-3 text-sm font-medium">{getClientName(appointment.clientId)}</div>
                          <div className="col-span-3 text-sm">{getTrainerName(appointment.trainerId)}</div>
                          <div className="col-span-2 text-sm">
                            {format(new Date(appointment.date), "MMM d, yyyy")}
                            <br />
                            {format(new Date(`2000-01-01T${appointment.time}`), "h:mm a")}
                          </div>
                          <div className="col-span-2 text-sm font-medium">₱50.00</div>
                          <div className="col-span-1">
                            <Badge variant="outline" className="bg-yellow-500/10 text-yellow-500">
                              Unpaid
                            </Badge>
                          </div>
                          <div className="col-span-1 text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={() => openMarkAsPaidDialog(appointment)}
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))
                  ) : (
                    <div className="flex items-center justify-center h-24">
                      <p className="text-sm text-muted-foreground">No unpaid sessions found</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports">
          <Card>
            <CardHeader>
              <CardTitle>Payment Reports</CardTitle>
              <CardDescription>Financial reports and analytics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <h3 className="text-lg font-medium mb-4">Monthly Revenue</h3>
                  <div className="h-[300px] w-full">
                    <div className="flex h-full items-end gap-2">
                      {Array.from({ length: 12 }).map((_, i) => {
                        const height = 30 + Math.random() * 70
                        return (
                          <div
                            key={i}
                            className="bg-primary/80 rounded-md w-full"
                            style={{ height: `${height}%` }}
                          ></div>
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
                </div>

                <div>
                  <h3 className="text-lg font-medium mb-4">Payment Methods</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-sm font-medium leading-none">Cash</p>
                        <p className="text-sm text-muted-foreground">In-person payments</p>
                      </div>
                      <div className="flex items-center">
                        <div className="h-4 w-4 rounded-full bg-green-500 mr-2"></div>
                        <span className="font-medium">65%</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-sm font-medium leading-none">Credit Card</p>
                        <p className="text-sm text-muted-foreground">Online payments</p>
                      </div>
                      <div className="flex items-center">
                        <div className="h-4 w-4 rounded-full bg-blue-500 mr-2"></div>
                        <span className="font-medium">25%</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-sm font-medium leading-none">Bank Transfer</p>
                        <p className="text-sm text-muted-foreground">Direct deposits</p>
                      </div>
                      <div className="flex items-center">
                        <div className="h-4 w-4 rounded-full bg-yellow-500 mr-2"></div>
                        <span className="font-medium">10%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <h3 className="text-lg font-medium mb-4">Revenue by Trainer</h3>
                <div className="rounded-md border">
                  <div className="grid grid-cols-12 p-4 font-medium border-b">
                    <div className="col-span-4">Trainer</div>
                    <div className="col-span-2">Sessions</div>
                    <div className="col-span-3">Revenue</div>
                    <div className="col-span-3">% of Total</div>
                  </div>
                  <div className="divide-y">
                    {trainers.length > 0 ? (
                      trainers.map((trainer) => {
                        const trainerSessions = appointments.filter(
                          (app) => app.trainerId === trainer.id && app.isPaid,
                        ).length
                        const trainerRevenue = trainerSessions * 50 // Assuming ₱50 per session
                        const percentage =
                          stats.totalRevenue > 0 ? Math.round((trainerRevenue / stats.totalRevenue) * 100) : 0

                        return (
                          <div key={trainer.id} className="grid grid-cols-12 p-4 items-center">
                            <div className="col-span-4 text-sm font-medium">{trainer.name}</div>
                            <div className="col-span-2 text-sm">{trainerSessions}</div>
                            <div className="col-span-3 text-sm">₱{trainerRevenue.toLocaleString()}</div>
                            <div className="col-span-3">
                              <div className="w-full bg-gray-200 rounded-full h-2.5">
                                <div
                                  className="bg-primary h-2.5 rounded-full"
                                  style={{ width: `${percentage}%` }}
                                ></div>
                              </div>
                              <span className="text-xs text-muted-foreground">{percentage}%</span>
                            </div>
                          </div>
                        )
                      })
                    ) : (
                      <div className="flex items-center justify-center h-24">
                        <p className="text-sm text-muted-foreground">No trainers found</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end mt-6">
                <Button className="mr-2">
                  <BarChart className="mr-2 h-4 w-4" />
                  Generate Detailed Report
                </Button>
                <Button variant="outline">
                  <Download className="mr-2 h-4 w-4" />
                  Export as PDF
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Mark as Paid Dialog */}
      <Dialog open={markAsPaidDialog} onOpenChange={setMarkAsPaidDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Mark Session as Paid</DialogTitle>
            <DialogDescription>Confirm payment for this training session.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {selectedAppointment && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium">Client</p>
                    <p className="text-sm">{getClientName(selectedAppointment.clientId)}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Trainer</p>
                    <p className="text-sm">{getTrainerName(selectedAppointment.trainerId)}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium">Date</p>
                    <p className="text-sm">{format(new Date(selectedAppointment.date), "MMMM d, yyyy")}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Time</p>
                    <p className="text-sm">{format(new Date(`2000-01-01T${selectedAppointment.time}`), "h:mm a")}</p>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium">Amount</p>
                  <p className="text-lg font-bold">₱50.00</p>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMarkAsPaidDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleMarkAsPaid} disabled={loading}>
              {loading ? "Processing..." : "Confirm Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Payment Dialog */}
      <Dialog open={addPaymentDialog} onOpenChange={setAddPaymentDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Payment</DialogTitle>
            <DialogDescription>Record a new payment in the system.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="clientId">Client</Label>
                <Select value={paymentData.clientId} onValueChange={(value) => handleSelectChange("clientId", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select client" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="trainerId">Trainer</Label>
                <Select value={paymentData.trainerId} onValueChange={(value) => handleSelectChange("trainerId", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select trainer" />
                  </SelectTrigger>
                  <SelectContent>
                    {trainers.map((trainer) => (
                      <SelectItem key={trainer.id} value={trainer.id}>
                        {trainer.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="date">Date</Label>
                <Input id="date" name="date" type="date" value={paymentData.date} onChange={handleInputChange} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="amount">Amount (₱)</Label>
                <Input
                  id="amount"
                  name="amount"
                  type="number"
                  value={paymentData.amount}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="paymentMethod">Payment Method</Label>
              <Select
                value={paymentData.paymentMethod}
                onValueChange={(value) => handleSelectChange("paymentMethod", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select payment method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="credit_card">Credit Card</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="bank_transfer">GCash</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="notes">Notes</Label>
              <Input
                id="notes"
                name="notes"
                value={paymentData.notes}
                onChange={handleInputChange}
                placeholder="Additional information"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddPaymentDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddPayment} disabled={loading}>
              {loading ? "Adding..." : "Add Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default OwnerPayments
