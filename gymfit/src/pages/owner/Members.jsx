"use client"

import { useState, useEffect } from "react"
import { useAuth } from "../../contexts/AuthContext"
import axios from "axios"
import { format } from "date-fns"
import { Edit, MoreHorizontal, Search, Trash, User, UserPlus } from "lucide-react"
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
import { useNavigate, useSearchParams } from "react-router-dom"
import { useIsMobile } from "../../hooks/use-mobile"
import { TableHeader, TableRow, TableHead } from "@/components/ui/table"

const OwnerMembers = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const recentOnly = searchParams.get("filter") === "recent"
  const [users, setUsers] = useState([])
  const [filteredUsers, setFilteredUsers] = useState([])
  const [searchQuery, setSearchQuery] = useState("")
  const [membershipStatus, setMembershipStatus] = useState("all")
  const [loading, setLoading] = useState(true)
  const [addUserDialog, setAddUserDialog] = useState(false)
  const [editUserDialog, setEditUserDialog] = useState(false)
  const [deleteUserDialog, setDeleteUserDialog] = useState(false)
  const [viewUserDialog, setViewUserDialog] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)
  const [formData, setFormData] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    role: "trainee",
    status: "active"
  })
  const [editFormData, setEditFormData] = useState({
    name: "",
    email: "",
    role: "trainee",
    status: "active"
  })
  const isMobile = useIsMobile();

  useEffect(() => {
    fetchUsers()
  }, [])

  useEffect(() => {
    filterUsers()
  }, [users, searchQuery, membershipStatus, recentOnly])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const response = await axios.get("http://localhost:3001/users?role=trainee")
      setUsers(response.data)
    } catch (error) {
      console.error("Error fetching users:", error)
      toast.error("Failed to load members")
    } finally {
      setLoading(false)
    }
  }

  const filterUsers = () => {
    let filtered = [...users]

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (user) =>
          user.name.toLowerCase().includes(query) ||
          user.email.toLowerCase().includes(query) ||
          user.username.toLowerCase().includes(query),
      )
    }

    // Filter by membership status
    if (membershipStatus !== "all") {
      filtered = filtered.filter((user) => user.status === membershipStatus)
    }

    // The dashboard's Recent button links here with ?filter=recent
    if (recentOnly) {
      const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
      filtered = filtered.filter((user) => new Date(user.createdAt).getTime() > weekAgo)
    }

    setFilteredUsers(filtered)
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleMembershipTypeChange = (value) => {
    setFormData((prev) => ({ ...prev, membershipType: value }))
  }

  const handleAddUser = async () => {
    try {
      setLoading(true)

      // Check if email already exists
      const checkUser = await axios.get(`http://localhost:3001/users?email=${formData.email}`)

      if (checkUser.data.length > 0) {
        toast.error("User with this email already exists")
        return
      }

      // Check if username already exists
      const checkUsername = await axios.get(`http://localhost:3001/users?username=${formData.username}`)

      if (checkUsername.data.length > 0) {
        toast.error("Username already taken")
        return
      }

      const response = await axios.post("http://localhost:3001/users", {
        ...formData,
        role: "trainee",
        status: "active",
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.name)}&background=random`,
        createdAt: new Date().toISOString(),
      })

      setUsers([...users, response.data])
      setAddUserDialog(false)
      resetForm()
      toast.success("Member added successfully")
    } catch (error) {
      console.error("Error adding user:", error)
      toast.error("Failed to add member")
    } finally {
      setLoading(false)
    }
  }

  const handleEditUser = async () => {
    if (!selectedUser) return

    try {
      setLoading(true)

      // Check if email already exists and it's not the current user's email
      if (formData.email !== selectedUser.email) {
        const checkUser = await axios.get(`http://localhost:3001/users?email=${formData.email}`)

        if (checkUser.data.length > 0) {
          toast.error("User with this email already exists")
          return
        }
      }

      // Check if username already exists and it's not the current user's username
      if (formData.username !== selectedUser.username) {
        const checkUsername = await axios.get(`http://localhost:3001/users?username=${formData.username}`)

        if (checkUsername.data.length > 0) {
          toast.error("Username already taken")
          return
        }
      }

      const updateData = {
        name: formData.name,
        username: formData.username,
        email: formData.email,
        status: formData.status
      }

      // Only update password if it's provided
      if (formData.password) {
        updateData.password = formData.password
      }

      const response = await axios.patch(`http://localhost:3001/users/${selectedUser.id}`, updateData)

      setUsers(users.map((u) => (u.id === selectedUser.id ? response.data : u)))
      setEditUserDialog(false)
      resetForm()
      toast.success("Member updated successfully")
    } catch (error) {
      console.error("Error updating user:", error)
      toast.error("Failed to update member")
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteUser = async () => {
    if (!selectedUser) return

    try {
      setLoading(true)
      await axios.delete(`http://localhost:3001/users/${selectedUser.id}`)

      setUsers(users.filter((u) => u.id !== selectedUser.id))
      setDeleteUserDialog(false)
      toast.success("Member deleted successfully")
    } catch (error) {
      console.error("Error deleting user:", error)
      toast.error("Failed to delete member")
    } finally {
      setLoading(false)
    }
  }

  const openEditDialog = (user) => {
    setSelectedUser(user)
    setFormData({
      name: user.name,
      username: user.username,
      email: user.email,
      password: "", // Don't set the password
      status: user.status,
    })
    setEditUserDialog(true)
  }

  const openViewDialog = (user) => {
    setSelectedUser(user)
    setViewUserDialog(true)
  }

  const openDeleteDialog = (user) => {
    setSelectedUser(user)
    setDeleteUserDialog(true)
  }

  const resetForm = () => {
    setFormData({
      name: "",
      username: "",
      email: "",
      password: "",
      role: "trainee",
      status: "active"
    })
    setSelectedUser(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-2">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Member Management</h2>
        <p className="text-sm sm:text-base text-muted-foreground">Manage your gym members and their memberships.</p>
      </div>

      <div className={isMobile ? "flex flex-col gap-4" : "flex flex-col sm:flex-row justify-between gap-4"}>
        <div className={isMobile ? "flex flex-col gap-4" : "flex items-center gap-2 flex-1"}>
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search members..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={membershipStatus} onValueChange={setMembershipStatus}>
            <SelectTrigger className={isMobile ? "w-full" : "w-[180px]"}>
              <SelectValue placeholder="Membership status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Members</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => setAddUserDialog(true)} className={isMobile ? "w-full" : undefined}>
          <UserPlus className="mr-2 h-4 w-4" />
          Add Member
        </Button>
      </div>

      {recentOnly && (
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          Showing members who joined in the last 7 days
          <Button variant="outline" size="sm" onClick={() => setSearchParams({})}>
            Show all
          </Button>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Members</CardTitle>
          <CardDescription>View and manage all gym members</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="w-full overflow-x-auto">
            {isMobile ? (
              <div className="space-y-4">
                {filteredUsers.length > 0 ? (
                  filteredUsers.map((user) => (
                    <div key={user.id} className="rounded-lg border p-4 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate">{user.name}</p>
                          <p className="text-sm text-muted-foreground truncate">{user.email}</p>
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
                            <DropdownMenuItem onClick={() => openViewDialog(user)}>
                              <User className="mr-2 h-4 w-4" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openDeleteDialog(user)}>
                              <Trash className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className={user.status === "active" ? "bg-green-500/10 text-green-500" : "bg-yellow-500/10 text-yellow-500"}>
                          {user.status === "active" ? "Active" : "Pending"}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          Joined {format(new Date(user.createdAt), "MMM d, yyyy")}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-sm text-muted-foreground">
                    No members found
                  </div>
                )}
              </div>
            ) : (
              <table className="min-w-full table-auto">
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Username</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <tbody className="bg-white divide-y divide-gray-100">
                  {filteredUsers.length > 0 ? (
                    filteredUsers.map((user, index) => (
                      <tr  key={user.id}
                            className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                        <td className="px-4 py-4 whitespace-nowrap flex items-center gap-3 min-w-[120px]">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                            <User className="h-5 w-5 text-primary" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium truncate">{user.name}</p>
                          </div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap min-w-[100px]">
                          <span className="text-sm truncate">{user.username}</span>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap min-w-[160px]">
                          <span className="text-sm truncate">{user.email}</span>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap min-w-[120px]">
                          <span className="text-sm text-muted-foreground">
                            {format(new Date(user.createdAt), "MMM d, yyyy")}
                          </span>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap min-w-[80px]">
                          <Badge variant="outline" className={user.status === "active" ? "bg-green-500/10 text-green-500" : "bg-yellow-500/10 text-yellow-500"}>
                            {user.status === "active" ? "Active" : "Pending"}
                          </Badge>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap min-w-[80px] text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => openViewDialog(user)}>
                                <User className="mr-2 h-4 w-4" />
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => openDeleteDialog(user)}>
                                <Trash className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted-foreground">
                        No members found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Add Member Dialog */}
      <Dialog open={addUserDialog} onOpenChange={setAddUserDialog}>
        <DialogContent className={isMobile ? "w-[95vw] max-w-[95vw] p-4" : "sm:max-w-[500px]"}>
          <DialogHeader>
            <DialogTitle>Add New Member</DialogTitle>
            <DialogDescription>Create a new member account in the system.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Full Name</Label>
              <Input id="name" name="name" value={formData.name} onChange={handleInputChange} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="username">Username</Label>
              <Input id="username" name="username" value={formData.username} onChange={handleInputChange} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" value={formData.email} onChange={handleInputChange} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleInputChange}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="status">Status</Label>
              <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className={isMobile ? "flex-col gap-2" : ""}>
            <Button variant="outline" onClick={() => setAddUserDialog(false)} className={isMobile ? "w-full" : ""}>
              Cancel
            </Button>
            <Button onClick={handleAddUser} disabled={loading} className={isMobile ? "w-full" : ""}>
              {loading ? "Adding..." : "Add Member"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Member Dialog */}
      <Dialog open={editUserDialog} onOpenChange={setEditUserDialog}>
        <DialogContent className={isMobile ? "w-[95vw] max-w-[95vw] p-4" : "sm:max-w-[500px]"}>
          <DialogHeader>
            <DialogTitle>Edit Member</DialogTitle>
            <DialogDescription>Update member information.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-name">Full Name</Label>
              <Input id="edit-name" name="name" value={formData.name} onChange={handleInputChange} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="username">Username</Label>
              <Input id="username" name="username" value={formData.username} onChange={handleInputChange} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-email">Email</Label>
              <Input id="edit-email" name="email" type="email" value={formData.email} onChange={handleInputChange} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-password">Password (leave blank to keep current)</Label>
              <Input
                id="edit-password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleInputChange}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="status">Status</Label>
              <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className={isMobile ? "flex-col gap-2" : ""}>
            <Button variant="outline" onClick={() => setEditUserDialog(false)} className={isMobile ? "w-full" : ""}>
              Cancel
            </Button>
            <Button onClick={handleEditUser} disabled={loading} className={isMobile ? "w-full" : ""}>
              {loading ? "Updating..." : "Update Member"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Member Dialog */}
      <Dialog open={viewUserDialog} onOpenChange={setViewUserDialog}>
        <DialogContent className={isMobile ? "w-[95vw] max-w-[95vw] p-4" : "sm:max-w-[600px]"}>
          <DialogHeader>
            <DialogTitle>Member Details</DialogTitle>
            <DialogDescription>View member information</DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-4">
            {selectedUser && (
              <>
                <div className="flex items-center space-x-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                    <User className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">{selectedUser.name}</h3>
                    <p className="text-sm text-muted-foreground">{selectedUser.email}</p>
                  </div>
                </div>

                <div className="grid gap-4">
                  <div className="grid gap-2">
                    <h4 className="text-sm font-medium text-muted-foreground">Account Information</h4>
                    <div className="grid gap-2 rounded-lg border p-4">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium">Username</span>
                        <span className="text-sm">{selectedUser.username}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm font-medium">Status</span>
                        <Badge variant="outline" className={selectedUser.status === "active" ? "bg-green-500/10 text-green-500" : "bg-yellow-500/10 text-yellow-500"}>
                          {selectedUser.status === "active" ? "Active" : "Pending"}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm font-medium">Role</span>
                        <span className="text-sm capitalize">{selectedUser.role}</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <h4 className="text-sm font-medium text-muted-foreground">Membership Details</h4>
                    <div className="grid gap-2 rounded-lg border p-4">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium">Member Since</span>
                        <span className="text-sm text-muted-foreground">
                          {format(new Date(selectedUser.createdAt), "MMM d, yyyy")}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm font-medium">Last Updated</span>
                        <span className="text-sm text-muted-foreground">
                          {format(new Date(selectedUser.updatedAt || selectedUser.createdAt), "MMM d, yyyy")}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <h4 className="text-sm font-medium text-muted-foreground">Contact Information</h4>
                    <div className="grid gap-2 rounded-lg border p-4">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium">Email</span>
                        <span className="text-sm">{selectedUser.email}</span>
                      </div>
                      {selectedUser.phone && (
                        <div className="flex justify-between">
                          <span className="text-sm font-medium">Phone</span>
                          <span className="text-sm">{selectedUser.phone}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewUserDialog(false)} className={isMobile ? "w-full" : ""}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Member Dialog */}
      <Dialog open={deleteUserDialog} onOpenChange={setDeleteUserDialog}>
        <DialogContent className={isMobile ? "w-[95vw] max-w-[95vw] p-4" : "sm:max-w-[425px]"}>
          <DialogHeader>
            <DialogTitle>Delete Member</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this member? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {selectedUser && (
              <div className="flex items-center space-x-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <User className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">{selectedUser.name}</p>
                  <p className="text-sm text-muted-foreground">{selectedUser.email}</p>
                </div>
              </div>
            )}
          </div>
          <DialogFooter className={isMobile ? "flex-col gap-2" : ""}>
            <Button variant="outline" onClick={() => setDeleteUserDialog(false)} className={isMobile ? "w-full" : ""}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteUser} disabled={loading} className={isMobile ? "w-full" : ""}>
              {loading ? "Deleting..." : "Delete Member"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default OwnerMembers