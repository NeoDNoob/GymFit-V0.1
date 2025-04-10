"use client"

import { createContext, useContext, useState, useEffect } from "react"
import axios from "axios"
import { toast } from "sonner"

const AuthContext = createContext()

export const useAuth = () => useContext(AuthContext)

export const AuthProvider = ({ children }) => {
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

  const login = async (username, password) => {
    try {
      setLoading(true)
      // In a real app, you would validate credentials against your backend
      const response = await axios.get(`http://localhost:3001/users?username=${username}`)

      if (response.data.length === 0) {
        toast.error("User not found")
        return false
      }

      const user = response.data[0]

      // Simple password check (in a real app, you'd use proper authentication)
      if (user.password !== password) {
        toast.error("Invalid password")
        return false
      }

      // Remove password from user object before storing
      const { password: _, ...userWithoutPassword } = user

      // Store user in state and localStorage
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
        role: userData.role || "client", // Default role is client
        createdAt: new Date().toISOString(),
      })

      // Remove password from user object before storing
      const { password: _, ...userWithoutPassword } = response.data

      // Store user in state and localStorage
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

  // Verify user session periodically
  useEffect(() => {
    if (user) {
      const verifyUser = async () => {
        try {
          const response = await axios.get(`http://localhost:3001/users/${user.id}`)
          if (!response.data) {
            // User no longer exists in the database
            logout()
          }
        } catch (error) {
          console.error("Error verifying user:", error)
        }
      }

      // Verify user every 5 minutes
      const interval = setInterval(verifyUser, 5 * 60 * 1000)
      return () => clearInterval(interval)
    }
  }, [user])

  const value = {
    user,
    isAuthenticated,
    loading,
    login,
    register,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
