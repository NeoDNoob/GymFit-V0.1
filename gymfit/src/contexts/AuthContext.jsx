"use client"

import React, { createContext, useContext, useState, useEffect } from "react"
import axios from "axios"
import { toast } from "sonner"

// Create context with default values
const AuthContext = createContext({
  user: null,
  isAuthenticated: false,
  loading: true,
  login: async () => {},
  register: async () => {},
  logout: () => {},
  updateUser: async () => false,
  changePassword: async () => false,
})

// Custom hook for using the auth context
export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}

// Provider component
export const AuthProvider = ({ children }) => {
  // All hooks at the top level
  const [user, setUser] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)

  // Load user from localStorage on initial render
  useEffect(() => {
    const loadUser = () => {
      try {
        const storedUser = localStorage.getItem("gymfit-user")
        if (storedUser) {
          const parsedUser = JSON.parse(storedUser)
          setUser(parsedUser)
          setIsAuthenticated(true)
        }
      } catch (error) {
        console.error("Error loading user from localStorage:", error)
        localStorage.removeItem("gymfit-user")
      } finally {
        setLoading(false)
      }
    }

    loadUser()
  }, [])

  // All functions defined at the top level
  const login = async (username, password) => {
    try {
      setLoading(true)
      const response = await axios.get(`http://localhost:3001/users?username=${username}`)

      if (response.data.length === 0) {
        toast.error("User not found")
        return false
      }

      const user = response.data[0]

      if (user.password !== password) {
        toast.error("Invalid password")
        return false
      }

      const { password: _, ...userWithoutPassword } = user

      setUser(userWithoutPassword)
      setIsAuthenticated(true)
      localStorage.setItem("gymfit-user", JSON.stringify(userWithoutPassword))

      toast.success(`Welcome back, ${user.name}!`)
      return true
    } catch (error) {
      console.error("Login error:", error)
      toast.error("An error occurred during login")
      return false
    } finally {
      setLoading(false)
    }
  }

  const register = async (userData) => {
    try {
      setLoading(true)

      // Check if username already exists
      const checkUsername = await axios.get(`http://localhost:3001/users?username=${userData.username}`)
      if (checkUsername.data.length > 0) {
        toast.error("Username already taken")
        return false
      }

      // Check if email already exists
      const checkEmail = await axios.get(`http://localhost:3001/users?email=${userData.email}`)
      if (checkEmail.data.length > 0) {
        toast.error("Email already in use")
        return false
      }

      // Create new user
      const response = await axios.post("http://localhost:3001/users", {
        ...userData,
        role: userData.role || "client",
        createdAt: new Date().toISOString(),
      })

      const { password: _, ...userWithoutPassword } = response.data

      setUser(userWithoutPassword)
      setIsAuthenticated(true)
      localStorage.setItem("gymfit-user", JSON.stringify(userWithoutPassword))

      toast.success("Registration successful!")
      return true
    } catch (error) {
      console.error("Registration error:", error)
      toast.error("An error occurred during registration")
      return false
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    setUser(null)
    setIsAuthenticated(false)
    localStorage.removeItem("gymfit-user")
    toast.success("Logged out successfully")
  }

  // Update the signed-in user's own profile/settings (never touches the password)
  const updateUser = async (updates) => {
    if (!user) return false
    try {
      const { password: _ignored, id: _id, role: _role, ...safe } = updates

      if (safe.username && safe.username !== user.username) {
        const res = await axios.get(`http://localhost:3001/users?username=${encodeURIComponent(safe.username)}`)
        if (res.data.some((u) => String(u.id) !== String(user.id))) {
          toast.error("Username already taken")
          return false
        }
      }

      if (safe.email && safe.email !== user.email) {
        const res = await axios.get(`http://localhost:3001/users?email=${encodeURIComponent(safe.email)}`)
        if (res.data.some((u) => String(u.id) !== String(user.id))) {
          toast.error("Email already in use")
          return false
        }
      }

      const response = await axios.patch(`http://localhost:3001/users/${user.id}`, {
        ...safe,
        updatedAt: new Date().toISOString(),
      })

      const { password: _, ...userWithoutPassword } = response.data
      setUser(userWithoutPassword)
      localStorage.setItem("gymfit-user", JSON.stringify(userWithoutPassword))
      return true
    } catch (error) {
      console.error("Update user error:", error)
      toast.error("Failed to save changes")
      return false
    }
  }

  const changePassword = async (currentPassword, newPassword) => {
    if (!user) return false
    try {
      const response = await axios.get(`http://localhost:3001/users/${user.id}`)
      if (response.data.password !== currentPassword) {
        toast.error("Current password is incorrect")
        return false
      }
      await axios.patch(`http://localhost:3001/users/${user.id}`, {
        password: newPassword,
        updatedAt: new Date().toISOString(),
      })
      toast.success("Password updated")
      return true
    } catch (error) {
      console.error("Change password error:", error)
      toast.error("Failed to update password")
      return false
    }
  }

  // Verify user session function defined at the top level
  const verifyUser = async () => {
    if (!user) return
    try {
      const response = await axios.get(`http://localhost:3001/users/${user.id}`)
      if (!response.data) {
        logout()
      }
    } catch (error) {
      console.error("Error verifying user:", error)
    }
  }

  // Verify user session periodically
  useEffect(() => {
    if (!user) return
    const interval = setInterval(verifyUser, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [user, verifyUser])

  // Context value defined at the top level
  const value = {
    user,
    isAuthenticated,
    loading,
    login,
    register,
    logout,
    updateUser,
    changePassword,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}