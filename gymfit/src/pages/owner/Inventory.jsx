"use client"

import { useState, useEffect } from "react"
import { useAuth } from "../../contexts/AuthContext"
import { useInventory } from "../../contexts/InventoryContext"
import { format } from "date-fns"
import { AlertTriangle, Check, Dumbbell, Edit, MoreHorizontal, Plus, Search, Trash, WrenchIcon } from "lucide-react"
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
  const [selectedStatus, setSelectedStatus] = useState("all")
  const [addEquipmentDialog, setAddEquipmentDialog] = useState(false)
  const [editEquipmentDialog, setEditEquipmentDialog] = useState(false)
  const [deleteEquipmentDialog, setDeleteEquipmentDialog] = useState(false)
  const [maintenanceDialog, setMaintenanceDialog] = useState(false)
  const [addCategoryDialog, setAddCategoryDialog] = useState(false)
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
    if (selectedStatus !== "all") {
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
            <Check className="mr-1 h-3 w-3" />
            Available
          </Badge>
        )
      case "maintenance":
        return (
          <Badge variant="outline" className="bg-yellow-500/10 text-yellow-500">
            <WrenchIcon className="mr-1 h-3 w-3" />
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

      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search equipment..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-[180px]">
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
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="available">Available</SelectItem>
              <SelectItem value="maintenance">Maintenance</SelectItem>
              <SelectItem value="out_of_order">Out of Order</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setAddCategoryDialog(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Category
          </Button>
          <Button onClick={() => setAddEquipmentDialog(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Equipment
          </Button>
        </div>
      </div>

      <Tabs defaultValue="all" className="space-y-4">
        <TabsList>
          <TabsTrigger value="all">All Equipment</TabsTrigger>
          <TabsTrigger value="available">Available</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <Card>
            <CardHeader>
              <CardTitle>All Equipment</CardTitle>
              <CardDescription>View and manage all gym equipment</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <div className="grid grid-cols-12 p-4 font-medium border-b">
                  <div className="col-span-3">Name</div>
                  <div className="col-span-2">Category</div>
                  <div className="col-span-2">Brand/Model</div>
                  <div className="col-span-2">Serial Number</div>
                  <div className="col-span-2">Status</div>
                  <div className="col-span-1 text-right">Actions</div>
                </div>
                <div className="divide-y">
                  {filteredEquipment.length > 0 ? (
                    filteredEquipment.map((equipment) => {
                      const category = categories.find((c) => c.id === equipment.categoryId)
                      return (
                        <div key={equipment.id} className="grid grid-cols-12 p-4 items-center">
                          <div className="col-span-3 flex items-center space-x-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                              <Dumbbell className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium">{equipment.name}</p>
                            </div>
                          </div>
                          <div className="col-span-2 text-sm">{category?.name || "Unknown"}</div>
                          <div className="col-span-2 text-sm">
                            {equipment.brand} {equipment.model}
                          </div>
                          <div className="col-span-2 text-sm">{equipment.serialNumber}</div>
                          <div className="col-span-2">{getStatusBadge(equipment.status)}</div>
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
                                <DropdownMenuItem onClick={() => openEditDialog(equipment)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => openDeleteDialog(equipment)}>
                                  <Trash className="mr-2 h-4 w-4" />
                                  Delete
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => openMaintenanceDialog(equipment)}>
                                  <WrenchIcon className="mr-2 h-4 w-4" />
                                  Log Maintenance
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      )
                    })
                  ) : (
                    <div className="flex items-center justify-center h-24">
                      <p className="text-sm text-muted-foreground">No equipment found</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="available">
          <Card>
            <CardHeader>
              <CardTitle>Available Equipment</CardTitle>
              <CardDescription>Equipment ready for use</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <div className="grid grid-cols-12 p-4 font-medium border-b">
                  <div className="col-span-3">Name</div>
                  <div className="col-span-2">Category</div>
                  <div className="col-span-2">Brand/Model</div>
                  <div className="col-span-2">Serial Number</div>
                  <div className="col-span-2">Last Maintenance</div>
                  <div className="col-span-1 text-right">Actions</div>
                </div>
                <div className="divide-y">
                  {filteredEquipment.filter((eq) => eq.status === "available").length > 0 ? (
                    filteredEquipment
                      .filter((eq) => eq.status === "available")
                      .map((equipment) => {
                        const category = categories.find((c) => c.id === equipment.categoryId)
                        return (
                          <div key={equipment.id} className="grid grid-cols-12 p-4 items-center">
                            <div className="col-span-3 flex items-center space-x-3">
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                                <Dumbbell className="h-5 w-5 text-primary" />
                              </div>
                              <div>
                                <p className="font-medium">{equipment.name}</p>
                              </div>
                            </div>
                            <div className="col-span-2 text-sm">{category?.name || "Unknown"}</div>
                            <div className="col-span-2 text-sm">
                              {equipment.brand} {equipment.model}
                            </div>
                            <div className="col-span-2 text-sm">{equipment.serialNumber}</div>
                            <div className="col-span-2 text-sm">
                              {equipment.lastMaintenance
                                ? format(new Date(equipment.lastMaintenance), "MMM d, yyyy")
                                : "Never"}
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
                                  <DropdownMenuItem onClick={() => openEditDialog(equipment)}>
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => openMaintenanceDialog(equipment)}>
                                    <WrenchIcon className="mr-2 h-4 w-4" />
                                    Log Maintenance
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>
                        )
                      })
                  ) : (
                    <div className="flex items-center justify-center h-24">
                      <p className="text-sm text-muted-foreground">No available equipment found</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="maintenance">
          <Card>
            <CardHeader>
              <CardTitle>Equipment in Maintenance</CardTitle>
              <CardDescription>Equipment that needs attention or repair</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <div className="grid grid-cols-12 p-4 font-medium border-b">
                  <div className="col-span-3">Name</div>
                  <div className="col-span-2">Category</div>
                  <div className="col-span-2">Status</div>
                  <div className="col-span-4">Notes</div>
                  <div className="col-span-1 text-right">Actions</div>
                </div>
                <div className="divide-y">
                  {filteredEquipment.filter((eq) => eq.status === "maintenance" || eq.status === "out_of_order")
                    .length > 0 ? (
                    filteredEquipment
                      .filter((eq) => eq.status === "maintenance" || eq.status === "out_of_order")
                      .map((equipment) => {
                        const category = categories.find((c) => c.id === equipment.categoryId)
                        return (
                          <div key={equipment.id} className="grid grid-cols-12 p-4 items-center">
                            <div className="col-span-3 flex items-center space-x-3">
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                                <Dumbbell className="h-5 w-5 text-primary" />
                              </div>
                              <div>
                                <p className="font-medium">{equipment.name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {equipment.brand} {equipment.model}
                                </p>
                              </div>
                            </div>
                            <div className="col-span-2 text-sm">{category?.name || "Unknown"}</div>
                            <div className="col-span-2">{getStatusBadge(equipment.status)}</div>
                            <div className="col-span-4 text-sm">{equipment.notes || "No notes available"}</div>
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
                                  <DropdownMenuItem onClick={() => openEditDialog(equipment)}>
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => openMaintenanceDialog(equipment)}>
                                    <WrenchIcon className="mr-2 h-4 w-4" />
                                    Update Maintenance
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>
                        )
                      })
                  ) : (
                    <div className="flex items-center justify-center h-24">
                      <p className="text-sm text-muted-foreground">No equipment in maintenance</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Equipment Dialog */}
      <Dialog open={addEquipmentDialog} onOpenChange={setAddEquipmentDialog}>
        <DialogContent className="sm:max-w-[500px]">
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
        <DialogContent className="sm:max-w-[500px]">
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
        <DialogContent className="sm:max-w-[425px]">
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
        <DialogContent className="sm:max-w-[425px]">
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
    </div>
  )
}

export default OwnerInventory
