"use client"

import { Label } from "@/components/ui/label"

import { useState, useEffect } from "react"
import { useAuth } from "../../contexts/AuthContext"
import axios from "axios"
import { format, startOfMonth, endOfMonth } from "date-fns"
import { Check, CreditCard, DollarSign, Download, MoreHorizontal, Search, X, BarChart, Plus } from "lucide-react"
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
import { Separator } from "@/components/ui/separator"
import { useIsMobile } from "../../hooks/use-mobile"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"

const OwnerPayments = () => {
  const { user } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [filteredAppointments, setFilteredAppointments] = useState([])
  const [searchQuery, setSearchQuery] = useState("")
  const [dateRange, setDateRange] = useState("all")
  const [loading, setLoading] = useState(true)
  const [markAsPaidDialog, setMarkAsPaidDialog] = useState(false)
  const [addPaymentDialog, setAddPaymentDialog] = useState(false)
  const [selectedAppointment, setSelectedAppointment] = useState(null)
  const [trainees, setTrainees] = useState([])
  const [trainors, setTrainors] = useState([])
  const [stats, setStats] = useState({
    totalRevenue: 0,
    monthlyRevenue: 0,
    paidSessions: 0,
    unpaidSessions: 0,
    totalSessions: 0,
  })
  const [paymentData, setPaymentData] = useState({
    traineeId: "",
    trainorId: "",
    date: format(new Date(), "yyyy-MM-dd"),
    amount: "50",
    paymentMethod: "cash",
    notes: "",
  })
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("cash")
  const [amount, setAmount] = useState("")
  const isMobile = useIsMobile();

  useEffect(() => {
    fetchAppointments()
    fetchUsers()
  }, [])

  useEffect(() => {
    filterAppointments()
  }, [appointments, searchQuery, dateRange])

  const fetchAppointments = async () => {
    try {
      setLoading(true)
      const response = await axios.get("http://localhost:3001/appointments")
      console.log('Fetched appointments:', response.data)
      
      // Map and validate appointments
      const validatedAppointments = response.data.map(appointment => {
        // Handle both old and new property names
        const traineeId = appointment.traineeId || appointment.clientId
        const trainorId = appointment.trainorId || appointment.trainerId
        
        return {
          ...appointment,
          traineeId,
          trainorId,
          // Ensure we're using the new property names consistently
          clientId: undefined,
          trainerId: undefined
        }
      }).filter(appointment => {
        const isValid = appointment && appointment.traineeId && appointment.trainorId
        if (!isValid) {
          console.warn('Invalid appointment data:', appointment)
        }
        return isValid
      })

      console.log('Validated appointments:', validatedAppointments)
      setAppointments(validatedAppointments)
    } catch (error) {
      console.error("Error fetching appointments:", error)
      toast.error("Failed to load appointments")
    } finally {
      setLoading(false)
    }
  }

  const fetchUsers = async () => {
    try {
      const [traineesResponse, trainorsResponse] = await Promise.all([
        axios.get("http://localhost:3001/users?role=trainee"),
        axios.get("http://localhost:3001/users?role=trainor")
      ])
      setTrainees(traineesResponse.data || [])
      setTrainors(trainorsResponse.data || [])
    } catch (error) {
      console.error("Error fetching users:", error)
      setTrainees([])
      setTrainors([])
    }
  }

  const filterAppointments = () => {
    let filtered = [...appointments]

    // Filter out cancelled and declined sessions
    filtered = filtered.filter((app) => !["cancelled", "declined", "pending"].includes(app.status))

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
    // For "all" dateRange, we don't need to filter by date

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter((app) => {
        const trainee = trainees.find((c) => c.id === app.traineeId)
        const trainor = trainors.find((t) => t.id === app.trainorId)
        return (
          (trainee && trainee.name.toLowerCase().includes(query)) ||
          (trainor && trainor.name.toLowerCase().includes(query)) ||
          app.date.includes(query)
        )
      })
    }

    setFilteredAppointments(filtered)

    // Calculate stats based on the filtered appointments
    const paidSessions = filtered.filter((app) => app.isPaid).length
    const unpaidSessions = filtered.filter((app) => !app.isPaid).length
    const totalRevenue = paidSessions * 50 // Assuming ₱50 per session

    // Calculate monthly revenue (always based on current month)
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
        paymentMethod: selectedPaymentMethod,
        amount: amount,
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
    if (!paymentData.traineeId || !paymentData.trainorId || !paymentData.date) {
      toast.error("Select a trainee, trainor and date")
      return
    }

    try {
      setLoading(true)

      // Create a new appointment with payment
      const newAppointment = {
        traineeId: paymentData.traineeId,
        trainorId: paymentData.trainorId,
        date: paymentData.date,
        trainerId: paymentData.trainorId, // schedules and reports use trainerId
        time: "12:00:00", // Default time
        startTime: "12:00:00",
        endTime: "13:00:00",
        amount: paymentData.amount,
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
    setSelectedPaymentMethod("cash")
    setAmount(appointment.amount || "50")
    setMarkAsPaidDialog(true)
  }

  const resetPaymentForm = () => {
    setPaymentData({
      traineeId: "",
      trainorId: "",
      date: format(new Date(), "yyyy-MM-dd"),
      amount: "50",
      paymentMethod: "cash",
      notes: "",
    })
  }

  const getTraineeName = (traineeId) => {
    console.log('Getting trainee name for ID:', traineeId)
    console.log('Available trainees:', trainees)
    if (!traineeId) return "Unknown Trainee"
    const trainee = trainees.find((c) => c.id === traineeId)
    console.log('Found trainee:', trainee)
    return trainee?.name || "Unknown Trainee"
  }

  const getTrainorName = (trainorId) => {
    console.log('Getting trainor name for ID:', trainorId)
    console.log('Available trainors:', trainors)
    if (!trainorId) return "Unknown Trainor"
    const trainor = trainors.find((t) => t.id === trainorId)
    console.log('Found trainor:', trainor)
    return trainor?.name || "Unknown Trainor"
  }

  const handlePaymentMethodChange = (appointmentId, value) => {
    setAppointments(appointments.map((app) =>
      app.id === appointmentId ? { ...app, paymentMethod: value } : app
    ))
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
              placeholder="Search by trainee or trainor..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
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

      <Tabs defaultValue="unpaid" className="space-y-4">
        <TabsList>
          <TabsTrigger value="unpaid">Unpaid Sessions</TabsTrigger>
          <TabsTrigger value="paid">Paid Sessions</TabsTrigger>
        </TabsList>

        <TabsContent value="unpaid">
          <Card>
            <CardHeader>
              <CardTitle>Unpaid Sessions</CardTitle>
              <CardDescription>View all unpaid sessions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="table-container">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Trainee</TableHead>
                      <TableHead>Trainer</TableHead>
                      <TableHead>Date & Time</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAppointments.filter((app) => !app.isPaid).length > 0 ? (
                      filteredAppointments
                        .filter((app) => !app.isPaid)
                        .map((appointment) => (
                          <TableRow key={appointment.id}>
                            <TableCell>{getTraineeName(appointment.traineeId)}</TableCell>
                            <TableCell>{getTrainorName(appointment.trainorId)}</TableCell>
                            <TableCell>
                              {format(new Date(appointment.date), "MMM d, yyyy")}<br />
                              {format(new Date(`2000-01-01T${appointment.time}`), "h:mm a")}
                            </TableCell>
                            <TableCell>₱{Number(appointment.amount || 50).toFixed(2)}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="bg-yellow-500/10 text-yellow-500">
                                Unpaid
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <button type="button" className="h-8 w-8 p-0 flex items-center justify-center rounded-md hover:bg-accent transition-colors">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                  <DropdownMenuItem onClick={() => openMarkAsPaidDialog(appointment)}>
                                    <Check className="mr-2 h-4 w-4" />
                                    Mark as Paid
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                          No unpaid sessions found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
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
              <div className="table-container">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Trainee</TableHead>
                      <TableHead>Trainer</TableHead>
                      <TableHead>Date & Time</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAppointments.filter((app) => app.isPaid).length > 0 ? (
                      filteredAppointments
                        .filter((app) => app.isPaid)
                        .map((appointment) => (
                          <TableRow key={appointment.id}>
                            <TableCell>{getTraineeName(appointment.traineeId)}</TableCell>
                            <TableCell>{getTrainorName(appointment.trainorId)}</TableCell>
                            <TableCell>
                              {format(new Date(appointment.date), "MMM d, yyyy")}<br />
                              {format(new Date(`2000-01-01T${appointment.time}`), "h:mm a")}
                            </TableCell>
                            <TableCell>₱{Number(appointment.amount || 50).toFixed(2)}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="bg-green-500/10 text-green-500">
                                Paid
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <button type="button" className="h-8 w-8 p-0 flex items-center justify-center rounded-md hover:bg-accent transition-colors">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                  <DropdownMenuItem onClick={() => openMarkAsPaidDialog(appointment)}>
                                    <Check className="mr-2 h-4 w-4" />
                                    Mark as Paid
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                          No paid sessions found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Mark as Paid Dialog */}
      <Dialog open={markAsPaidDialog} onOpenChange={setMarkAsPaidDialog}>
        <DialogContent className={isMobile ? "w-[95vw] max-w-[95vw] p-4" : "sm:max-w-[425px]"}>
          <DialogHeader>
            <DialogTitle>Mark Session as Paid</DialogTitle>
            <DialogDescription>Confirm payment for this training session.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {selectedAppointment && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium">Trainee</p>
                    <p className="text-sm">{getTraineeName(selectedAppointment.traineeId)}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Trainor</p>
                    <p className="text-sm">{getTrainorName(selectedAppointment.trainorId)}</p>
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
                  <Label htmlFor="paymentMethod">Payment Method</Label>
                  <Select
                    value={selectedPaymentMethod}
                    onValueChange={setSelectedPaymentMethod}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select payment method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="gcash">GCash</SelectItem>
                      <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="amount">Amount</Label>
                  <Input
                    id="amount"
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Enter amount"
                  />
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
        <DialogContent className={isMobile ? "w-[95vw] max-w-[95vw] p-4" : "sm:max-w-[500px]"}>
          <DialogHeader>
            <DialogTitle>Add New Payment</DialogTitle>
            <DialogDescription>Record a new payment in the system.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="traineeId">Trainee</Label>
                <Select value={paymentData.traineeId} onValueChange={(value) => handleSelectChange("traineeId", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select trainee" />
                  </SelectTrigger>
                  <SelectContent>
                    {trainees.map((trainee) => (
                      <SelectItem key={trainee.id} value={trainee.id}>
                        {trainee.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="trainorId">Trainor</Label>
                <Select value={paymentData.trainorId} onValueChange={(value) => handleSelectChange("trainorId", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select trainor" />
                  </SelectTrigger>
                  <SelectContent>
                    {trainors.map((trainor) => (
                      <SelectItem key={trainor.id} value={trainor.id}>
                        {trainor.name}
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
                  <SelectItem value="gcash">GCash</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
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