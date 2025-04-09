"use client"

import { createContext, useContext, useState, useEffect } from "react"
import axios from "axios"
import { toast } from "sonner"
import { useAuth } from "./AuthContext"

const InventoryContext = createContext()

export const useInventory = () => useContext(InventoryContext)

export const InventoryProvider = ({ children }) => {
  const { user } = useAuth()
  const [equipment, setEquipment] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user && (user.role === "admin" || user.role === "owner")) {
      fetchEquipment()
      fetchCategories()
    }
  }, [user])

  const fetchEquipment = async () => {
    try {
      setLoading(true)
      const response = await axios.get("http://localhost:3001/equipment")
      setEquipment(response.data)
    } catch (error) {
      console.error("Error fetching equipment:", error)
      toast.error("Failed to load equipment inventory")
    } finally {
      setLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const response = await axios.get("http://localhost:3001/categories")
      setCategories(response.data)
    } catch (error) {
      console.error("Error fetching categories:", error)
      toast.error("Failed to load equipment categories")
    }
  }

  const addEquipment = async (equipmentData) => {
    try {
      setLoading(true)

      const response = await axios.post("http://localhost:3001/equipment", {
        ...equipmentData,
        status: equipmentData.status || "available",
        addedBy: user.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })

      setEquipment([...equipment, response.data])
      toast.success("Equipment added successfully")
      return true
    } catch (error) {
      console.error("Error adding equipment:", error)
      toast.error("Failed to add equipment")
      return false
    } finally {
      setLoading(false)
    }
  }

  const updateEquipment = async (id, equipmentData) => {
    try {
      setLoading(true)

      const response = await axios.patch(`http://localhost:3001/equipment/${id}`, {
        ...equipmentData,
        updatedAt: new Date().toISOString(),
      })

      setEquipment(equipment.map((item) => (item.id === id ? response.data : item)))

      toast.success("Equipment updated successfully")
      return true
    } catch (error) {
      console.error("Error updating equipment:", error)
      toast.error("Failed to update equipment")
      return false
    } finally {
      setLoading(false)
    }
  }

  const deleteEquipment = async (id) => {
    try {
      setLoading(true)

      await axios.delete(`http://localhost:3001/equipment/${id}`)

      setEquipment(equipment.filter((item) => item.id !== id))
      toast.success("Equipment deleted successfully")
      return true
    } catch (error) {
      console.error("Error deleting equipment:", error)
      toast.error("Failed to delete equipment")
      return false
    } finally {
      setLoading(false)
    }
  }

  const addMaintenanceLog = async (equipmentId, logData) => {
    try {
      setLoading(true)

      // Get current equipment
      const equipmentResponse = await axios.get(`http://localhost:3001/equipment/${equipmentId}`)
      const currentEquipment = equipmentResponse.data

      // Create or update maintenance logs array
      const maintenanceLogs = currentEquipment.maintenanceLogs || []

      const newLog = {
        id: Date.now().toString(),
        ...logData,
        loggedBy: user.id,
        timestamp: new Date().toISOString(),
      }

      maintenanceLogs.push(newLog)

      // Update equipment with new logs
      const response = await axios.patch(`http://localhost:3001/equipment/${equipmentId}`, {
        maintenanceLogs,
        status: logData.changesStatus ? logData.newStatus : currentEquipment.status,
        updatedAt: new Date().toISOString(),
      })

      setEquipment(equipment.map((item) => (item.id === equipmentId ? response.data : item)))

      toast.success("Maintenance log added successfully")
      return true
    } catch (error) {
      console.error("Error adding maintenance log:", error)
      toast.error("Failed to add maintenance log")
      return false
    } finally {
      setLoading(false)
    }
  }

  const value = {
    equipment,
    categories,
    loading,
    fetchEquipment,
    fetchCategories,
    addEquipment,
    updateEquipment,
    deleteEquipment,
    addMaintenanceLog,
  }

  return <InventoryContext.Provider value={value}>{children}</InventoryContext.Provider>
}
