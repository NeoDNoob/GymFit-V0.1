"use client"

import { useState, useEffect } from "react"
import { useSearchParams } from "react-router-dom"
import { useAuth } from "../../contexts/AuthContext"
import { useInventory } from "../../contexts/InventoryContext"
import { format } from "date-fns"
import { AlertTriangle, Check, Dumbbell, Edit, MoreHorizontal, Plus, Search, Trash, WrenchIcon, Eye } from "lucide-react"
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
import { Textarea } from "@/components/ui/textarea"
import axios from "axios"
import { toast } from "sonner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useIsMobile } from "../../hooks/use-mobile"

const OwnerInventory = () => {
  const {} = useAuth()
  const {
    equipment,
    categories,
    loading,
    fetchEquipment,
    fetchCategories,
    addEquipment,
    updateEquipment,
    deleteEquipment,
    addMaintenanceLog,
  } = useInventory()

  const [filteredEquipment, setFilteredEquipment] = useState([])
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [searchParams] = useSearchParams()
  const [selectedStatus, setSelectedStatus] = useState("all")

  // The dashboard's Maintenance button links here with ?filter=maintenance
  useEffect(() => {
    setSelectedStatus(searchParams.get("filter") === "maintenance" ? "needs_attention" : "all")
  }, [searchParams])
  const [addEquipmentDialog, setAddEquipmentDialog] = useState(false)
  const [editEquipmentDialog, setEditEquipmentDialog] = useState(false)
  const [deleteEquipmentDialog, setDeleteEquipmentDialog] = useState(false)
  const [maintenanceDialog, setMaintenanceDialog] = useState(false)
  const [addCategoryDialog, setAddCategoryDialog] = useState(false)
  const [viewEquipmentDialog, setViewEquipmentDialog] = useState(false)
  const [selectedEquipment, setSelectedEquipment] = useState(null)
  const [formData, setFormData] = useState({
    name: "",
    categoryId: "",
    brand: "",
    model: "",
    serialNumber: "",
    purchaseDate: "",
    purchasePrice: "",
    status: "available",
    notes: "",
  })
  const [maintenanceData, setMaintenanceData] = useState({
    description: "",
    changesStatus: false,
    newStatus: "available",
  })
  const [categoryData, setCategoryData] = useState({
    name: "",
    description: "",
  })

  const isMobile = useIsMobile();

  useEffect(() => {
    fetchEquipment()
    fetchCategories()
  }, [])

  useEffect(() => {
    filterEquipment()
  }, [equipment, searchQuery, selectedCategory, selectedStatus])

  const filterEquipment = () => {
    let filtered = [...equipment]

    // Filter by category
    if (selectedCategory !== "all") {
      filtered = filtered.filter((eq) => eq.categoryId === selectedCategory)
    }

    // Filter by status
    if (selectedStatus === "needs_attention") {
      filtered = filtered.filter((eq) => eq.status === "maintenance" || eq.status === "out_of_order")
    } else if (selectedStatus !== "all") {
      filtered = filtered.filter((eq) => eq.status === selectedStatus)
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (eq) =>
          eq.name.toLowerCase().includes(query) ||
          eq.brand.toLowerCase().includes(query) ||
          eq.model.toLowerCase().includes(query) ||
          eq.serialNumber.toLowerCase().includes(query),
      )
    }

    setFilteredEquipment(filtered)
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleMaintenanceInputChange = (e) => {
    const { name, value } = e.target
    setMaintenanceData((prev) => ({ ...prev, [name]: value }))
  }

  const handleCategoryInputChange = (e) => {
    const { name, value } = e.target
    setCategoryData((prev) => ({ ...prev, [name]: value }))
  }

  const handleStatusChange = (value) => {
    setFormData((prev) => ({ ...prev, status: value }))
  }

  const handleCategoryChange = (value) => {
    setFormData((prev) => ({ ...prev, categoryId: value }))
  }

  const handleMaintenanceStatusChange = (value) => {
    setMaintenanceData((prev) => ({ ...prev, newStatus: value }))
  }

  const handleAddEquipment = async () => {
    const success = await addEquipment(formData)

    if (success) {
      setAddEquipmentDialog(false)
      resetForm()
    }
  }

  const handleEditEquipment = async () => {
    if (!selectedEquipment) return

    const success = await updateEquipment(selectedEquipment.id, formData)

    if (success) {
      setEditEquipmentDialog(false)
      resetForm()
    }
  }

  const handleDeleteEquipment = async () => {
    if (!selectedEquipment) return

    const success = await deleteEquipment(selectedEquipment.id)

    if (success) {
      setDeleteEquipmentDialog(false)
      setSelectedEquipment(null)
    }
  }

  const handleAddMaintenanceLog = async () => {
    if (!selectedEquipment) return

    const success = await addMaintenanceLog(selectedEquipment.id, maintenanceData)

    if (success) {
      setMaintenanceDialog(false)
      setMaintenanceData({
        description: "",
        changesStatus: false,
        newStatus: "available",
      })
    }
  }

  const handleAddCategory = async () => {
    try {
      const response = await axios.post("http://localhost:3001/categories", categoryData)

      // Refresh categories
      fetchCategories()

      setCategoryData({
        name: "",
        description: "",
      })

      setAddCategoryDialog(false)
      toast.success("Category added successfully")
    } catch (error) {
      console.error("Error adding category:", error)
      toast.error("Failed to add category")
    }
  }

  const openViewDialog = (equipment) => {
    setSelectedEquipment(equipment)
    setViewEquipmentDialog(true)
  }

  const openEditDialog = (equipment) => {
    setSelectedEquipment(equipment)
    setFormData({
      name: equipment.name,
      categoryId: equipment.categoryId,
      brand: equipment.brand,
      model: equipment.model,
      serialNumber: equipment.serialNumber,
      purchaseDate: equipment.purchaseDate,
      purchasePrice: equipment.purchasePrice || "",
      status: equipment.status,
      notes: equipment.notes || "",
    })
    setEditEquipmentDialog(true)
  }

  const openDeleteDialog = (equipment) => {
    setSelectedEquipment(equipment)
    setDeleteEquipmentDialog(true)
  }

  const openMaintenanceDialog = (equipment) => {
    setSelectedEquipment(equipment)
    setMaintenanceDialog(true)
  }

  const resetForm = () => {
    setFormData({
      name: "",
      categoryId: "",
      brand: "",
      model: "",
      serialNumber: "",
      purchaseDate: "",
      purchasePrice: "",
      status: "available",
      notes: "",
    })
    setSelectedEquipment(null)
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case "available":
        return (
          <Badge variant="outline" className="bg-green-500/10 text-green-500">
            <Check className="mr-1 h-3 w-3 text-red-600" />
            Available
          </Badge>
        )
      case "maintenance":
        return (
          <Badge variant="outline" className="bg-yellow-500/10 text-yellow-500">
            <WrenchIcon className="mr-1 h-3 w-3 text-red-600" />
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
            <Check className="mr-1 h-3 w-3 text-red-600" />
            {status}
          </Badge>
        )
    }
  }

  const calculateTotalValue = () => {
    return equipment
      .reduce((total, item) => {
        return total + (Number.parseFloat(item.purchasePrice) || 0)
      }, 0)
      .toFixed(2)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Equipment Inventory</h2>
        <p className="text-muted-foreground">Manage gym equipment, maintenance, and categories.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Equipment</CardTitle>
            <Dumbbell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{equipment.length}</div>
            <p className="text-xs text-muted-foreground">
              {equipment.filter((e) => e.status === "available").length} available
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Equipment Value</CardTitle>
            <Dumbbell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₱{calculateTotalValue()}</div>
            <p className="text-xs text-muted-foreground">Total investment</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Maintenance</CardTitle>
            <WrenchIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{equipment.filter((e) => e.status === "maintenance").length}</div>
            <p className="text-xs text-muted-foreground">Items in maintenance</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Out of Order</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{equipment.filter((e) => e.status === "out_of_order").length}</div>
            <p className="text-xs text-muted-foreground">Items needing replacement</p>
          </CardContent>
        </Card>
      </div>

      <div className={isMobile ? "flex flex-col gap-2" : "flex flex-col sm:flex-row justify-between gap-4"}>
        <div className={isMobile ? "flex flex-col gap-2 w-full" : "flex items-center gap-2 flex-1"}>
          <div className="relative w-full">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search equipment..."
              className={isMobile ? "pl-8 w-full text-sm h-9" : "pl-8 text-sm h-9"}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className={isMobile ? "flex gap-2 w-full" : "flex gap-2"}>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className={isMobile ? "w-full text-sm h-9" : "w-[180px] text-sm h-9"}>
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className={isMobile ? "w-full text-sm h-9" : "w-[180px] text-sm h-9"}>
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="needs_attention">Needs Attention</SelectItem>
              <SelectItem value="available">Available</SelectItem>
              <SelectItem value="maintenance">Maintenance</SelectItem>
              <SelectItem value="out_of_order">Out of Order</SelectItem>
            </SelectContent>
          </Select>
        </div>
        </div>
        <div className={isMobile ? "flex gap-2 w-full" : "flex gap-2"}>
          <Button variant="outline" onClick={() => setAddCategoryDialog(true)} className={isMobile ? "flex-1 h-9 text-sm" : "h-9 text-sm"}>
            <Plus className="mr-2 h-4 w-4" />
            Add Category
          </Button>
          <Button onClick={() => setAddEquipmentDialog(true)} className={isMobile ? "flex-1 h-9 text-sm" : "h-9 text-sm"}>
            <Plus className="mr-2 h-4 w-4" />
            Add Equipment
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Equipment Inventory</CardTitle>
          <CardDescription>Manage and track all gym equipment</CardDescription>
        </CardHeader>
        <CardContent>
          {isMobile ? (
            <div className="space-y-4">
              {filteredEquipment.length > 0 ? (
                filteredEquipment.map((eq) => (
                  <div key={eq.id} className="rounded-lg border p-4 space-y-2 bg-white">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{eq.name}</p>
                        <p className="text-xs text-muted-foreground">{categories.find((c) => c.id === eq.categoryId)?.name || "Unknown"}</p>
                      </div>
                      {getStatusBadge(eq.status)}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs">Brand: {eq.brand}</span>
                      <span className="text-xs">Model: {eq.model}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs">Serial: {eq.serialNumber}</span>
                      <span className="text-xs">Purchased: {format(new Date(eq.purchaseDate), "MMM d, yyyy")}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs">₱{Number(eq.purchasePrice).toLocaleString()}</span>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => openViewDialog(eq)}>
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEditDialog(eq)}>
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openMaintenanceDialog(eq)}>
                            <WrenchIcon className="mr-2 h-4 w-4" />
                            Log Maintenance
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openDeleteDialog(eq)}>
                            <Trash className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-sm text-muted-foreground">No equipment found</div>
              )}
            </div>
          ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-900 text-white hover:bg-gray-800">
                  <TableHead className="whitespace-nowrap text-white">Name</TableHead>
                  <TableHead className="whitespace-nowrap text-white">Category</TableHead>
                  <TableHead className="whitespace-nowrap text-white">Brand</TableHead>
                  <TableHead className="whitespace-nowrap text-white">Model</TableHead>
                  <TableHead className="whitespace-nowrap text-white">Serial Number</TableHead>
                  <TableHead className="whitespace-nowrap text-white">Purchase Date</TableHead>
                  <TableHead className="whitespace-nowrap text-white">Status</TableHead>
                  <TableHead className="whitespace-nowrap text-white text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEquipment.length > 0 ? (
                  filteredEquipment.map((eq, index) => (
                    <TableRow 
                      key={eq.id}
                      className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                    >
                      <TableCell className="font-medium whitespace-nowrap">{eq.name}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {categories.find((c) => c.id === eq.categoryId)?.name || "Unknown"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{eq.brand}</TableCell>
                      <TableCell className="whitespace-nowrap">{eq.model}</TableCell>
                      <TableCell className="whitespace-nowrap">{eq.serialNumber}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {format(new Date(eq.purchaseDate), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {getStatusBadge(eq.status)}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => openViewDialog(eq)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openEditDialog(eq)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openMaintenanceDialog(eq)}>
                              <WrenchIcon className="mr-2 h-4 w-4" />
                              Log Maintenance
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openDeleteDialog(eq)}>
                              <Trash className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      <p className="text-sm text-muted-foreground">No equipment found</p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          )}
        </CardContent>
      </Card>

      {/* Add Equipment Dialog */}
      <Dialog open={addEquipmentDialog} onOpenChange={setAddEquipmentDialog}>
        <DialogContent className={isMobile ? "w-[95vw] max-w-[95vw] p-4" : "sm:max-w-[500px]"}>
          <DialogHeader>
            <DialogTitle>Add New Equipment</DialogTitle>
            <DialogDescription>Add a new piece of equipment to the inventory.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Equipment Name</Label>
                <Input id="name" name="name" value={formData.name} onChange={handleInputChange} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="category">Category</Label>
                <Select value={formData.categoryId} onValueChange={handleCategoryChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="brand">Brand</Label>
                <Input id="brand" name="brand" value={formData.brand} onChange={handleInputChange} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="model">Model</Label>
                <Input id="model" name="model" value={formData.model} onChange={handleInputChange} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="serialNumber">Serial Number</Label>
                <Input
                  id="serialNumber"
                  name="serialNumber"
                  value={formData.serialNumber}
                  onChange={handleInputChange}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="purchaseDate">Purchase Date</Label>
                <Input
                  id="purchaseDate"
                  name="purchaseDate"
                  type="date"
                  value={formData.purchaseDate}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="purchasePrice">Purchase Price (₱)</Label>
                <Input
                  id="purchasePrice"
                  name="purchasePrice"
                  type="number"
                  value={formData.purchasePrice}
                  onChange={handleInputChange}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="status">Status</Label>
                <Select value={formData.status} onValueChange={handleStatusChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                    <SelectItem value="out_of_order">Out of Order</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" name="notes" value={formData.notes} onChange={handleInputChange} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddEquipmentDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddEquipment} disabled={loading}>
              {loading ? "Adding..." : "Add Equipment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Equipment Dialog */}
      <Dialog open={editEquipmentDialog} onOpenChange={setEditEquipmentDialog}>
        <DialogContent className={isMobile ? "w-[95vw] max-w-[95vw] p-4" : "sm:max-w-[500px]"}>
          <DialogHeader>
            <DialogTitle>Edit Equipment</DialogTitle>
            <DialogDescription>Update equipment information.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-name">Equipment Name</Label>
                <Input id="edit-name" name="name" value={formData.name} onChange={handleInputChange} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-category">Category</Label>
                <Select value={formData.categoryId} onValueChange={handleCategoryChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-brand">Brand</Label>
                <Input id="edit-brand" name="brand" value={formData.brand} onChange={handleInputChange} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-model">Model</Label>
                <Input id="edit-model" name="model" value={formData.model} onChange={handleInputChange} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-serialNumber">Serial Number</Label>
                <Input
                  id="edit-serialNumber"
                  name="serialNumber"
                  value={formData.serialNumber}
                  onChange={handleInputChange}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-purchaseDate">Purchase Date</Label>
                <Input
                  id="edit-purchaseDate"
                  name="purchaseDate"
                  type="date"
                  value={formData.purchaseDate}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-purchasePrice">Purchase Price (₱)</Label>
                <Input
                  id="edit-purchasePrice"
                  name="purchasePrice"
                  type="number"
                  value={formData.purchasePrice}
                  onChange={handleInputChange}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-status">Status</Label>
                <Select value={formData.status} onValueChange={handleStatusChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                    <SelectItem value="out_of_order">Out of Order</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-notes">Notes</Label>
              <Textarea id="edit-notes" name="notes" value={formData.notes} onChange={handleInputChange} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditEquipmentDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditEquipment} disabled={loading}>
              {loading ? "Updating..." : "Update Equipment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Equipment Dialog */}
      <Dialog open={deleteEquipmentDialog} onOpenChange={setDeleteEquipmentDialog}>
        <DialogContent className={isMobile ? "w-[95vw] max-w-[95vw] p-4" : "sm:max-w-[425px]"}>
          <DialogHeader>
            <DialogTitle>Delete Equipment</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this equipment? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {selectedEquipment && (
              <div className="flex items-center space-x-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <Dumbbell className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">{selectedEquipment.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {selectedEquipment.brand} {selectedEquipment.model}
                  </p>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteEquipmentDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteEquipment} disabled={loading}>
              {loading ? "Deleting..." : "Delete Equipment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Maintenance Log Dialog */}
      <Dialog open={maintenanceDialog} onOpenChange={setMaintenanceDialog}>
        <DialogContent className={isMobile ? "w-[95vw] max-w-[95vw] p-4" : "sm:max-w-[425px]"}>
          <DialogHeader>
            <DialogTitle>Log Maintenance</DialogTitle>
            <DialogDescription>Record maintenance activity for this equipment.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {selectedEquipment && (
              <div className="flex items-center space-x-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <Dumbbell className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">{selectedEquipment.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {selectedEquipment.brand} {selectedEquipment.model}
                  </p>
                </div>
              </div>
            )}
            <div className="grid gap-2">
              <Label htmlFor="maintenance-description">Maintenance Description</Label>
              <Textarea
                id="maintenance-description"
                name="description"
                value={maintenanceData.description}
                onChange={handleMaintenanceInputChange}
                placeholder="Describe the maintenance performed..."
              />
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="changes-status"
                checked={maintenanceData.changesStatus}
                onChange={(e) => setMaintenanceData((prev) => ({ ...prev, changesStatus: e.target.checked }))}
                className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
              />
              <Label htmlFor="changes-status" className="text-sm font-normal">
                Change equipment status
              </Label>
            </div>
            {maintenanceData.changesStatus && (
              <div className="grid gap-2">
                <Label htmlFor="new-status">New Status</Label>
                <Select value={maintenanceData.newStatus} onValueChange={handleMaintenanceStatusChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select new status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                    <SelectItem value="out_of_order">Out of Order</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMaintenanceDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddMaintenanceLog} disabled={loading}>
              {loading ? "Saving..." : "Save Maintenance Log"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Category Dialog */}
      <Dialog open={addCategoryDialog} onOpenChange={setAddCategoryDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Add New Category</DialogTitle>
            <DialogDescription>Create a new equipment category.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="category-name">Category Name</Label>
              <Input
                id="category-name"
                name="name"
                value={categoryData.name}
                onChange={handleCategoryInputChange}
                placeholder="e.g. Cardio Equipment"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="category-description">Description</Label>
              <Textarea
                id="category-description"
                name="description"
                value={categoryData.description}
                onChange={handleCategoryInputChange}
                placeholder="Describe this category..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddCategoryDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddCategory} disabled={loading}>
              {loading ? "Adding..." : "Add Category"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Equipment Dialog */}
      <Dialog open={viewEquipmentDialog} onOpenChange={setViewEquipmentDialog}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Equipment Details</DialogTitle>
            <DialogDescription>View detailed information about this equipment.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {selectedEquipment && (
              <>
                <div className="flex items-center space-x-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                    <Dumbbell className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">{selectedEquipment.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {selectedEquipment.brand} {selectedEquipment.model}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Category</Label>
                    <p className="text-sm">
                      {categories.find((c) => c.id === selectedEquipment.categoryId)?.name || "Unknown"}
                    </p>
                  </div>
                  <div className="grid gap-2">
                    <Label>Status</Label>
                    <p className="text-sm">{getStatusBadge(selectedEquipment.status)}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Serial Number</Label>
                    <p className="text-sm">{selectedEquipment.serialNumber}</p>
                  </div>
                  <div className="grid gap-2">
                    <Label>Purchase Date</Label>
                    <p className="text-sm">
                      {selectedEquipment.purchaseDate
                        ? format(new Date(selectedEquipment.purchaseDate), "MMM d, yyyy")
                        : "Not specified"}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Purchase Price</Label>
                    <p className="text-sm">
                      {selectedEquipment.purchasePrice
                        ? `₱${parseFloat(selectedEquipment.purchasePrice).toLocaleString()}`
                        : "Not specified"}
                    </p>
                  </div>
                  <div className="grid gap-2">
                    <Label>Last Maintenance</Label>
                    <p className="text-sm">
                      {selectedEquipment.lastMaintenance
                        ? format(new Date(selectedEquipment.lastMaintenance), "MMM d, yyyy")
                        : "Never"}
                    </p>
                  </div>
                </div>
                {selectedEquipment.notes && (
                  <div className="grid gap-2">
                    <Label>Notes</Label>
                    <p className="text-sm">{selectedEquipment.notes}</p>
                  </div>
                )}
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewEquipmentDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default OwnerInventory