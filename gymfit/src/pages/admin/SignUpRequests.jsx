"use client"

import { useState, useEffect } from "react"
import { useAuth } from "../../contexts/AuthContext"
import axios from "axios"
import { format } from "date-fns"
import { Check, X, UserPlus, Search, Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { Table, TableHeader, TableBody, TableCell, TableRow, TableHead } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

const SignUpRequests = () => {
  const { user } = useAuth()
  const [requests, setRequests] = useState([])
  const [filteredRequests, setFilteredRequests] = useState([])
  const [searchQuery, setSearchQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [approveDialog, setApproveDialog] = useState(false)
  const [rejectDialog, setRejectDialog] = useState(false)
  const [imagePreview, setImagePreview] = useState(null)
  const [imageDialog, setImageDialog] = useState(false)

  useEffect(() => {
    fetchRequests()
  }, [])

  useEffect(() => {
    filterRequests()
  }, [requests, searchQuery])

  const fetchRequests = async () => {
    try {
      setLoading(true)
      const response = await axios.get("http://localhost:3001/signup-requests")
      setRequests(response.data)
    } catch (error) {
      console.error("Error fetching requests:", error)
      toast.error("Failed to load sign-up requests")
    } finally {
      setLoading(false)
    }
  }

  const filterRequests = () => {
    let filtered = [...requests]

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (request) =>
          request.firstName.toLowerCase().includes(query) ||
          request.lastName.toLowerCase().includes(query) ||
          request.email.toLowerCase().includes(query) ||
          request.username.toLowerCase().includes(query)
      )
    }

    setFilteredRequests(filtered)
  }

  const handleApprove = async () => {
    if (!selectedRequest) return

    try {
      setLoading(true)
      // Get the signup request data
      const requestResponse = await axios.get(`http://localhost:3001/signup-requests/${selectedRequest.id}`)
      const userData = requestResponse.data

      // Check for duplicate email
      const emailCheck = await axios.get(`http://localhost:3001/users?email=${userData.email}`)
      if (emailCheck.data.length > 0) {
        toast.error("A user with this email already exists")
        return
      }

      // Check for duplicate username
      const usernameCheck = await axios.get(`http://localhost:3001/users?username=${userData.username}`)
      if (usernameCheck.data.length > 0) {
        toast.error("A user with this username already exists")
        return
      }

      // Add user to users collection with active status
      userData.status = "active"
      await axios.post("http://localhost:3001/users", userData)

      // Delete the signup request
      await axios.delete(`http://localhost:3001/signup-requests/${selectedRequest.id}`)

      toast.success("Request approved successfully")
      setApproveDialog(false)
      setSelectedRequest(null)
      fetchRequests()
    } catch (error) {
      console.error("Error approving request:", error)
      toast.error("Failed to approve request")
    } finally {
      setLoading(false)
    }
  }

  const handleReject = async () => {
    if (!selectedRequest) return

    try {
      setLoading(true)
      // Delete the signup request
      await axios.delete(`http://localhost:3001/signup-requests/${selectedRequest.id}`)
      toast.success("Request rejected successfully")
      setRejectDialog(false)
      setSelectedRequest(null)
      fetchRequests()
    } catch (error) {
      console.error("Error rejecting request:", error)
      toast.error("Failed to reject request")
    } finally {
      setLoading(false)
    }
  }

  const handleViewImage = (request) => {
    setSelectedRequest(request)
    setImagePreview(request.idImage)
    setImageDialog(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Sign-up Requests</h2>
        <p className="text-muted-foreground">Review and manage new account requests.</p>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search requests..."
            className="pl-8"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pending Requests</CardTitle>
          <CardDescription>Review and approve or reject new account requests</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="table-container">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[200px]">Name</TableHead>
                  <TableHead className="w-[150px]">Username</TableHead>
                  <TableHead className="w-[200px]">Email</TableHead>
                  <TableHead className="w-[120px]">Role</TableHead>
                  <TableHead className="w-[150px]">Date</TableHead>
                  <TableHead className="w-[100px]">ID Image</TableHead>
                  <TableHead className="w-[100px] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="table-body">
                {filteredRequests.length > 0 ? (
                  filteredRequests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell className="font-medium">
                        {request.firstName} {request.middleName ? request.middleName + ' ' : ''}{request.lastName}
                      </TableCell>
                      <TableCell>{request.username}</TableCell>
                      <TableCell>{request.email}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {request.role === 'trainee' ? 'Trainee' : 'Trainor'}
                        </Badge>
                      </TableCell>
                      <TableCell>{format(new Date(request.createdAt), "MMM d, yyyy")}</TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewImage(request)}
                        >
                          <Eye className="h-4 w-4 mr-2 text-red-600" />
                          View ID
                        </Button>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => {
                              setSelectedRequest(request)
                              setApproveDialog(true)
                            }}
                          >
                            <Check className="h-4 w-4 text-red-600" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => {
                              setSelectedRequest(request)
                              setRejectDialog(true)
                            }}
                          >
                            <X className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <p className="text-sm text-muted-foreground">No pending requests found</p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Approve Dialog */}
      <Dialog open={approveDialog} onOpenChange={setApproveDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Approve Sign-up Request</DialogTitle>
            <DialogDescription>
              Are you sure you want to approve this sign-up request? This will create a new user account.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleApprove} disabled={loading}>
              {loading ? "Approving..." : "Yes, Approve"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialog} onOpenChange={setRejectDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Reject Sign-up Request</DialogTitle>
            <DialogDescription>
              Are you sure you want to reject this sign-up request? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleReject} disabled={loading}>
              {loading ? "Rejecting..." : "Yes, Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image Preview Dialog */}
      <Dialog open={imageDialog} onOpenChange={setImageDialog}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>ID Image Preview</DialogTitle>
            <DialogDescription>
              Review the uploaded ID image
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-center p-4">
            {imagePreview && (
              <img 
                src={imagePreview} 
                alt="ID Preview" 
                className="max-w-full max-h-[400px] object-contain rounded-lg"
              />
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImageDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default SignUpRequests 