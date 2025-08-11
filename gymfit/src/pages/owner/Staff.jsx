"use client"

import { useState, useEffect } from "react"
import { useAuth } from "../../contexts/AuthContext"
import axios from "axios"
import { format } from "date-fns"
import { Edit, MoreHorizontal, Search, Trash, User, Clock } from "lucide-react"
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
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { useIsMobile } from "../../hooks/use-mobile"
import { Table, TableHeader, TableRow, TableHead, TableCell } from "@/components/ui/table"

const OwnerStaff = () => {
  const { user } = useAuth()
  const [staff, setStaff] = useState([])
  const [filteredStaff, setFilteredStaff] = useState([])
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedRole, setSelectedRole] = useState("all")
  const [loading, setLoading] = useState(true)
  const [viewStaffDialog, setViewStaffDialog] = useState(false)
  const [deleteStaffDialog, setDeleteStaffDialog] = useState(false)
  const [selectedStaff, setSelectedStaff] = useState(null)
  const [appointments, setAppointments] = useState([])
  const [formData, setFormData] = useState({
    name: "",
    username: "",
    email: "",
    role: "trainor",
    status: "active",
    schedule: {
      monday: { start: "09:00", end: "17:00" },
      tuesday: { start: "09:00", end: "17:00" },
      wednesday: { start: "09:00", end: "17:00" },
      thursday: { start: "09:00", end: "17:00" },
      friday: { start: "09:00", end: "17:00" },
      saturday: { start: "09:00", end: "13:00" },
      sunday: { start: "", end: "" }
    }
  })
  const isMobile = useIsMobile();

  useEffect(() => {
    fetchStaff()
    fetchAppointments()
  }, [])

  useEffect(() => {
    filterStaff()
  }, [staff, searchQuery, selectedRole])

  const fetchStaff = async () => {
    try {
      setLoading(true)
      const response = await axios.get("http://localhost:3001/users")
      // Filter to only show staff members (trainers and admins)
      const staffMembers = response.data.filter(user =>
        user.role === "trainor" || user.role === "admin"
      )
      setStaff(staffMembers)
    } catch (error) {
      console.error("Error fetching staff:", error)
      toast.error("Failed to load staff")
    } finally {
      setLoading(false)
    }
  }

  const fetchAppointments = async () => {
    try {
      const response = await axios.get("http://localhost:3001/appointments")
      setAppointments(response.data)
    } catch (error) {
      console.error("Error fetching appointments:", error)
      toast.error("Failed to load appointments")
    }
  }

  const filterStaff = () => {
    let filtered = [...staff]

    // Filter by role
    if (selectedRole !== "all") {
      filtered = filtered.filter((member) => member.role === selectedRole)
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (member) =>
          member.name.toLowerCase().includes(query) ||
          member.email.toLowerCase().includes(query) ||
          member.username.toLowerCase().includes(query)
      )
    }

    setFilteredStaff(filtered)
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleScheduleChange = (day, field, value) => {
    setFormData((prev) => ({
      ...prev,
      schedule: {
        ...prev.schedule,
        [day]: {
          ...prev.schedule[day],
          [field]: value
        }
      }
    }))
  }

  const handleDeleteStaff = async () => {
    if (!selectedStaff) return

    try {
      setLoading(true)
      await axios.delete(`http://localhost:3001/users/${selectedStaff.id}`)
      setStaff(staff.filter((s) => s.id !== selectedStaff.id))
      setDeleteStaffDialog(false)
      toast.success("Staff member terminated successfully")
    } catch (error) {
      console.error("Error deleting staff:", error)
      toast.error("Failed to terminate staff member")
    } finally {
      setLoading(false)
    }
  }

  const openViewDialog = (member) => {
    setSelectedStaff(member)
    setFormData({
      name: member.name,
      username: member.username,
      email: member.email,
      role: member.role,
      status: member.status || "active",
      schedule: member.schedule || {
        monday: { start: "09:00", end: "17:00" },
        tuesday: { start: "09:00", end: "17:00" },
        wednesday: { start: "09:00", end: "17:00" },
        thursday: { start: "09:00", end: "17:00" },
        friday: { start: "09:00", end: "17:00" },
        saturday: { start: "09:00", end: "13:00" },
        sunday: { start: "", end: "" }
      }
    })
    setViewStaffDialog(true)
  }

  const openDeleteDialog = (member) => {
    setSelectedStaff(member)
    setDeleteStaffDialog(true)
  }

  const resetForm = () => {
    setFormData({
      name: "",
      username: "",
      email: "",
      role: "trainor",
      status: "active",
      schedule: {
        monday: { start: "09:00", end: "17:00" },
        tuesday: { start: "09:00", end: "17:00" },
        wednesday: { start: "09:00", end: "17:00" },
        thursday: { start: "09:00", end: "17:00" },
        friday: { start: "09:00", end: "17:00" },
        saturday: { start: "09:00", end: "13:00" },
        sunday: { start: "", end: "" }
      }
    })
    setSelectedStaff(null)
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-500/10 text-green-500">Active</Badge>
      case "inactive":
        return <Badge className="bg-red-500/10 text-red-500">Inactive</Badge>
      default:
        return <Badge className="bg-gray-500/10 text-gray-500">Unknown</Badge>
    }
  }

  const getTodaySessions = (trainerId) => {
    const today = new Date()
    const todayAppointments = appointments.filter(app => {
      const appDate = new Date(app.date)
      return (
        app.trainerId === trainerId &&
        appDate.getDate() === today.getDate() &&
        appDate.getMonth() === today.getMonth() &&
        appDate.getFullYear() === today.getFullYear()
      )
    })

    const completedSessions = todayAppointments.filter(app =>
      new Date(`${app.date}T${app.time}`) < new Date() &&
      app.status !== "cancelled" &&
      app.status !== "declined"
    ).length

    const scheduledSessions = todayAppointments.filter(app =>
      new Date(`${app.date}T${app.time}`) > new Date() &&
      app.status === "scheduled"
    ).length

    return { completed: completedSessions, scheduled: scheduledSessions }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-2">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Staff Management</h2>
        <p className="text-sm sm:text-base text-muted-foreground">Manage your gym staff and their schedules.</p>
      </div>

      <div className={isMobile ? "flex flex-col gap-4" : "flex flex-col sm:flex-row justify-between gap-4"}>
        <div className={isMobile ? "flex flex-col gap-4" : "flex items-center gap-2 flex-1"}>
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search staff..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={selectedRole} onValueChange={setSelectedRole}>
            <SelectTrigger className={isMobile ? "w-full" : "w-[180px]"}>
              <SelectValue placeholder="Filter by role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Staff</SelectItem>
              <SelectItem value="trainor">Trainers</SelectItem>
              <SelectItem value="admin">Admins</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Staff Members</CardTitle>
          <CardDescription>View and manage all staff members</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="w-full overflow-x-auto">
            {isMobile ? (
              <div className="space-y-4">
                {filteredStaff.length > 0 ? (
                  filteredStaff.map((member) => (
                    <div key={member.id} className="rounded-lg border p-4 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate">{member.name}</p>
                          <p className="text-sm text-muted-foreground truncate">{member.email}</p>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => openViewDialog(member)}>
                              <User className="mr-2 h-4 w-4" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openDeleteDialog(member)}>
                              <Trash className="mr-2 h-4 w-4" />
                              Terminate
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="capitalize">
                          {member.role}
                        </Badge>
                        {getStatusBadge(member.status)}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        Today's Sessions: {getTodaySessions ? getTodaySessions(member.id).length : 0}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-sm text-muted-foreground">
                    No staff members found
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-md border">
                <div className="overflow-x-auto">
                    <Table className="min-w-[800px]">
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Role</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Today's Sessions</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      {filteredStaff.length > 0 ? (
                        filteredStaff.map((member, index) => (
                          <TableRow
                            key={member.id}
                            className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}
                          >
                            <TableCell className="flex items-center space-x-3 min-w-[250px]">
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                                <User className="h-5 w-5 text-primary" />
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium truncate">{member.name}</p>
                                <p className="text-xs text-muted-foreground truncate">{member.email}</p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="capitalize">
                                {member.role}
                              </Badge>
                            </TableCell>
                            <TableCell>{getStatusBadge(member.status)}</TableCell>
                            <TableCell>
                              <Clock className="h-4 w-4 mr-1 inline-block" />
                              <span className="text-xs">
                                {getTodaySessions ? getTodaySessions(member.id).scheduled : 0}
                              </span>
                            </TableCell>
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem onClick={() => openViewDialog(member)}>
                                    <User className="mr-2 h-4 w-4" />
                                    View Details
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => openDeleteDialog(member)}>
                                    <Trash className="mr-2 h-4 w-4" />
                                    Terminate
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={5} className="h-24 text-center">
                            <p className="text-sm text-muted-foreground">No staff members found</p>
                          </TableCell>
                        </TableRow>
                      )}
                    </Table>

                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* View Staff Dialog */}
      <Dialog open={viewStaffDialog} onOpenChange={setViewStaffDialog}>
        <DialogContent className={isMobile ? "w-[95vw] max-w-[95vw] p-4" : "sm:max-w-[600px]"}>
          <DialogHeader>
            <DialogTitle>Staff Details</DialogTitle>
            <DialogDescription>View staff information and schedule</DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-4">
            {selectedStaff && (
              <>
                <div className="flex items-center space-x-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                    <User className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">{selectedStaff.name}</h3>
                    <p className="text-sm text-muted-foreground">{selectedStaff.email}</p>
                  </div>
                </div>
                <div className="grid gap-4">
                  <div className="grid gap-2">
                    <h4 className="text-sm font-medium text-muted-foreground">Account Information</h4>
                    <div className="grid gap-2 rounded-lg border p-4">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium">Username</span>
                        <span className="text-sm">{selectedStaff.username}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm font-medium">Role</span>
                        <span className="text-sm capitalize">{selectedStaff.role}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm font-medium">Status</span>
                        {getStatusBadge(selectedStaff.status)}
                      </div>
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <h4 className="text-sm font-medium text-muted-foreground">Schedule</h4>
                    <div className="grid gap-2 rounded-lg border p-4">
                      {Object.entries(formData.schedule).map(([day, times]) => (
                        <div key={day} className="flex justify-between">
                          <span className="text-sm font-medium capitalize">{day}</span>
                          <span className="text-sm">
                            {times.start && times.end ? `${times.start} - ${times.end}` : "Off"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewStaffDialog(false)} className={isMobile ? "w-full" : ""}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Staff Dialog */}
      <Dialog open={deleteStaffDialog} onOpenChange={setDeleteStaffDialog}>
        <DialogContent className={isMobile ? "w-[95vw] max-w-[95vw] p-4" : "sm:max-w-[425px]"}>
          <DialogHeader>
            <DialogTitle>Terminate Staff</DialogTitle>
            <DialogDescription>
              Are you sure you want to terminate this staff member? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {selectedStaff && (
              <div className="flex items-center space-x-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <User className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">{selectedStaff.name}</p>
                  <p className="text-sm text-muted-foreground">{selectedStaff.email}</p>
                </div>
              </div>
            )}
          </div>
          <DialogFooter className={isMobile ? "flex-col gap-2" : ""}>
            <Button variant="outline" onClick={() => setDeleteStaffDialog(false)} className={isMobile ? "w-full" : ""}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteStaff} disabled={loading} className={isMobile ? "w-full" : ""}>
              {loading ? "Terminating..." : "Terminate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default OwnerStaff
