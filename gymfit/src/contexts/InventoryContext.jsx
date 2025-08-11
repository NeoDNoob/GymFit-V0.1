"use client"

import { createContext, useContext, useState, useEffect, useRef } from "react"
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
  const pollingInterval = useRef(null)

  useEffect(() => {
    if (user && (user.role === "admin" || user.role === "owner")) {
      fetchEquipment()
      fetchCategories()

      // Set up polling for real-time updates
      pollingInterval.current = setInterval(() => {
        fetchEquipment(true)
        fetchCategories(true)
      }, 30000) // Poll every 30 seconds
    }

    return () => {
      if (pollingInterval.current) {
        clearInterval(pollingInterval.current)
      }
    }
  }, [user])

  const fetchEquipment = async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      const response = await axios.get("http://localhost:3001/equipment")

      // Only update if there are changes
      if (JSON.stringify(response.data) !== JSON.stringify(equipment)) {
        setEquipment(response.data)
      }
    } catch (error) {
      console.error("Error fetching equipment:", error)
      if (!silent) toast.error("Failed to load equipment inventory")
    } finally {
      if (!silent) setLoading(false)
    }
  }

  const fetchCategories = async (silent = false) => {
    try {
      const response = await axios.get("http://localhost:3001/categories")

      // Only update if there are changes
      if (JSON.stringify(response.data) !== JSON.stringify(categories)) {
        setCategories(response.data)
      }
    } catch (error) {
      console.error("Error fetching categories:", error)
      if (!silent) toast.error("Failed to load equipment categories")
    }
  }

  const addEquipment = async (equipmentData) => {
    try {
      const response = await axios.post("http://localhost:3001/equipment", {
        ...equipmentData,
        addedBy: user.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        maintenanceLogs: [],
        lastMaintenance: null,
      })
      setEquipment((prev) => [...prev, response.data])
      toast.success("Equipment added successfully")
      return true
    } catch (error) {
      console.error("Error adding equipment:", error)
      toast.error("Failed to add equipment")
      return false
    }
  }

  const updateEquipment = async (id, equipmentData) => {
    try {
      const response = await axios.patch(`http://localhost:3001/equipment/${id}`, {
        ...equipmentData,
        updatedAt: new Date().toISOString(),
      })
      setEquipment((prev) => prev.map((eq) => (eq.id === id ? response.data : eq)))
      toast.success("Equipment updated successfully")
      return true
    } catch (error) {
      console.error("Error updating equipment:", error)
      toast.error("Failed to update equipment")
      return false
    }
  }

  const deleteEquipment = async (id) => {
    try {
      await axios.delete(`http://localhost:3001/equipment/${id}`)
      setEquipment((prev) => prev.filter((eq) => eq.id !== id))
      toast.success("Equipment deleted successfully")
      return true
    } catch (error) {
      console.error("Error deleting equipment:", error)
      toast.error("Failed to delete equipment")
      return false
    }
  }

  const addMaintenanceLog = async (equipmentId, maintenanceData) => {
    try {
      // First get the current equipment data from the server
      const response = await axios.get(`http://localhost:3001/equipment/${equipmentId}`)
      const equipment = response.data

      if (!equipment) {
        toast.error("Equipment not found")
        return false
      }

      const newMaintenanceLog = {
        id: Date.now().toString(),
        description: maintenanceData.description,
        performedBy: user.id,
        timestamp: new Date().toISOString(),
      }

      const updatedEquipment = {
        ...equipment,
        status: maintenanceData.changesStatus ? maintenanceData.newStatus : equipment.status,
        lastMaintenance: new Date().toISOString(),
        maintenanceLogs: [...(equipment.maintenanceLogs || []), newMaintenanceLog],
        updatedAt: new Date().toISOString(),
      }

      const updateResponse = await axios.patch(`http://localhost:3001/equipment/${equipmentId}`, updatedEquipment)
      setEquipment((prev) => prev.map((eq) => (eq.id === equipmentId ? updateResponse.data : eq)))
      toast.success("Maintenance log added successfully")
      return true
    } catch (error) {
      console.error("Error adding maintenance log:", error)
      toast.error("Failed to add maintenance log")
      return false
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
