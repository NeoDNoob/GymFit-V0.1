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
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
