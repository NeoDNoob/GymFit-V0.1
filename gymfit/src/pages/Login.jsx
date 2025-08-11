"use client"

import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { Dumbbell, LogIn, Eye, EyeOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"

const Login = () => {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [capsLockOn, setCapsLockOn] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleKeyDown = (e) => {
    if (e.getModifierState("CapsLock")) {
      setCapsLockOn(true)
    } else {
      setCapsLockOn(false)
    }
  }

  const handleKeyUp = (e) => {
    if (e.getModifierState("CapsLock")) {
      setCapsLockOn(true)
    } else {
      setCapsLockOn(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      const success = await login(username, password)

      if (success) {
        // Get user role from local storage
        const user = JSON.parse(localStorage.getItem("gymfit-user"))
        console.log('User data from localStorage:', user) // Debug log
        
        if (user && user.role) {
          // Normalize role name to lowercase for comparison
          const normalizedRole = user.role.toLowerCase()
          console.log('Normalized role:', normalizedRole) // Debug log
          
          // Map roles to their corresponding routes
          const roleToRouteMap = {
            'trainer': '/trainer/dashboard',
            'trainor': '/trainer/dashboard',
            'trainee': '/client/dashboard',
            'client': '/client/dashboard',
            'admin': '/admin/dashboard',
            'owner': '/owner/dashboard'
          }

          const route = roleToRouteMap[normalizedRole]
          if (route) {
            console.log('Navigating to:', route) // Debug log
            // Use navigate with replace and ensure we're using the correct path
            navigate(route, { replace: true })
          } else {
            console.error('Invalid role received:', user.role) // Debug log
            setError("Invalid user role")
            setIsLoading(false)
          }
        } else {
          console.error('User or role not found in localStorage') // Debug log
          setError("User role not found")
          setIsLoading(false)
        }
      } else {
        setIsLoading(false)
      }
    } catch (err) {
      console.error("Login error:", err)
      setError("An unexpected error occurred. Please try again.")
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Left Panel: Branding & Motivation */}
      <div className="relative flex-1 flex flex-col items-center justify-center bg-gradient-to-br from-primary via-primary-dark to-black text-primary-foreground p-8 md:p-12 animate-fade-in md:min-h-screen overflow-hidden">
        {/* SVG Dumbbell Pattern Overlay */}
        <svg className="absolute inset-0 w-full h-full opacity-10 pointer-events-none select-none" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
          <g>
            <rect x="40" y="40" width="60" height="20" rx="8" fill="#fff" fillOpacity="0.2" />
            <rect x="120" y="120" width="60" height="20" rx="8" fill="#fff" fillOpacity="0.2" />
            <rect x="200" y="200" width="60" height="20" rx="8" fill="#fff" fillOpacity="0.2" />
            <rect x="280" y="80" width="60" height="20" rx="8" fill="#fff" fillOpacity="0.2" />
            <rect x="80" y="280" width="60" height="20" rx="8" fill="#fff" fillOpacity="0.2" />
          </g>
        </svg>
        <div className="flex flex-col items-center gap-6 max-w-md mx-auto z-10">
          {/* Logo with red glow */}
          <div className="relative animate-fade-in-up">
            <span className="absolute inset-0 rounded-full blur-2xl opacity-60" style={{boxShadow: '0 0 60px 20px #e53935'}}></span>
            <img src="/_logo.png" alt="GymFit Logo" className="w-28 h-28 rounded-full border-4 border-primary-foreground/30 shadow-xl bg-background/80 relative z-10" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight drop-shadow-lg text-center animate-fade-in-up">Welcome to GymFit</h1>
          <p className="text-lg font-medium text-primary-foreground/90 text-center max-w-xs animate-fade-in-up">"Unleash your potential. Every rep counts. Every login is a step closer to your goals."</p>
          <div className="hidden md:block mt-8 animate-bounce-slow">
            <Dumbbell className="w-16 h-16 text-primary-foreground/40" />
          </div>
        </div>
      </div>

      {/* Right Panel: Login Card */}
      <div className="flex-1 flex items-center justify-center bg-background/80 p-4 md:p-12">
        <div className="w-full max-w-md animate-fade-in-up">
          <Card className="w-full shadow-[0_4px_32px_0_rgba(229,57,53,0.25)] border border-primary/30 bg-card/90 backdrop-blur-lg animate-fade-in-up">
            <CardHeader className="space-y-2 text-center pb-4">
              <span className="inline-block mb-2"><span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white border border-primary-dark shadow-sm">Sign in</span></span>
              <CardTitle className="text-3xl font-bold tracking-tight text-foreground">Account Login</CardTitle>
              <CardDescription className="text-base">Enter your credentials to access your account</CardDescription>
            </CardHeader>
            <CardContent>
              {error && (
                <div className="bg-primary/20 text-primary-dark text-sm p-3 rounded-md mb-4 animate-fade-in border border-primary-dark font-semibold">
                  {error}
                </div>
              )}
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2 text-left">
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    type="text"
                    placeholder="Enter your username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="h-11 focus:ring-2 focus:ring-primary"
                    autoComplete="username"
                  />
                </div>
                <div className="space-y-2 text-left">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyDown={handleKeyDown}
                      onKeyUp={handleKeyUp}
                      required
                      placeholder="Enter your password"
                      className="h-11 pr-12 focus:ring-2 focus:ring-primary"
                      autoComplete="current-password"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-1 top-1 h-9 w-9 text-muted-foreground hover:text-primary"
                      tabIndex={-1}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </Button>
                  </div>
                  {capsLockOn && (
                    <p className="text-primary-dark text-xs mt-1 font-semibold">Caps Lock is on</p>
                  )}
                  <Link to="/forgot-password" className="text-xs text-primary font-semibold hover:underline hover:decoration-2 hover:underline-offset-2 block mt-1 text-right transition-all">Forgot password?</Link>
                </div>
                <Button
                  type="submit"
                  className="w-full h-11 font-semibold text-base tracking-wide shadow-md bg-primary hover:bg-primary-dark transition-colors"
                  disabled={isLoading}
                  variant="default"
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <svg
                        className="animate-spin -ml-1 mr-2 h-5 w-5 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Signing in...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <LogIn className="h-5 w-5" />
                      Sign in
                    </span>
                  )}
                </Button>
              </form>
            </CardContent>
            <CardFooter className="flex flex-col gap-2 items-center pb-6 pt-2">
              <p className="text-sm text-muted-foreground">
                Don&apos;t have an account?{' '}
                <Link to="/register" className="text-primary font-semibold hover:underline hover:decoration-2 hover:underline-offset-2 font-medium transition-all">
                  Sign up
                </Link>
              </p>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default Login
