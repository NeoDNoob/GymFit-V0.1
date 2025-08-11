"use client"

import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { Dumbbell, UserPlus, Eye, EyeOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import axios from "axios"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

// Validation schema
const registerSchema = z.object({
  firstName: z.string()
    .min(2, "First name must be at least 2 characters")
    .max(50, "First name must not exceed 50 characters")
    .regex(/^[a-zA-Z\s-']+$/, "First name can only contain letters, spaces, hyphens, and apostrophes"),
  middleName: z.string()
    .max(50, "Middle name must not exceed 50 characters")
    .regex(/^[a-zA-Z\s-']*$/, "Middle name can only contain letters, spaces, hyphens, and apostrophes")
    .optional(),
  lastName: z.string()
    .min(2, "Last name must be at least 2 characters")
    .max(50, "Last name must not exceed 50 characters")
    .regex(/^[a-zA-Z\s-']+$/, "Last name can only contain letters, spaces, hyphens, and apostrophes"),
  username: z.string()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must not exceed 30 characters")
    .regex(/^[a-zA-Z0-9_-]+$/, "Username can only contain letters, numbers, underscores, and hyphens"),
  email: z.string()
    .email("Invalid email address")
    .min(5, "Email must be at least 5 characters")
    .max(100, "Email must not exceed 100 characters")
    .regex(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, "Invalid email format"),
  password: z.string()
    .min(8, "Password must be at least 8 characters")
    .max(50, "Password must not exceed 50 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),
  confirmPassword: z.string(),
  role: z.enum(["trainee", "trainor"]),
  birthday: z.string()
    .min(1, "Birthday is required")
    .refine((date) => {
      const today = new Date();
      const birthDate = new Date(date);
      const age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        return age - 1 >= 16;
      }
      return age >= 16;
    }, "You must be at least 16 years old"),
  mobileNumber: z.string()
    .min(11, "Mobile number must be at least 11 digits")
    .max(11, "Mobile number must not exceed 11 digits")
    .regex(/^09\d{9}$/, "Please enter a valid Philippine mobile number (09XXXXXXXXX)"),
  address: z.object({
    street: z.string()
      .min(1, "Street address is required")
      .max(100, "Street address must not exceed 100 characters"),
    barangay: z.string()
      .min(1, "Barangay is required")
      .max(50, "Barangay must not exceed 50 characters"),
    city: z.string()
      .min(1, "City is required")
      .max(50, "City must not exceed 50 characters"),
    province: z.string()
      .min(1, "Province is required")
      .max(50, "Province must not exceed 50 characters"),
    zipCode: z.string()
      .min(4, "Zip code must be 4 digits")
      .max(4, "Zip code must be 4 digits")
      .regex(/^\d{4}$/, "Please enter a valid 4-digit zip code")
  }),
  idImage: z.instanceof(File, { message: "Please upload a valid ID image" })
    .refine((file) => file.size <= 5 * 1024 * 1024, "File size must be less than 5MB")
    .refine((file) => ['image/jpeg', 'image/png', 'image/jpg'].includes(file.type), "Only .jpg, .jpeg, and .png files are allowed")
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"]
});

const Register = () => {
  const [formData, setFormData] = useState({
    firstName: "",
    middleName: "",
    lastName: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "trainee",
    birthday: "",
    address: {
      street: "",
      barangay: "",
      city: "",
      province: "",
      zipCode: ""
    },
    mobileNumber: "",
    status: "pending",
    idImage: null
  })
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const {
    register: formRegister,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    setError
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: formData
  });

  const handleChange = (e) => {
    const { name, value } = e.target
    if (name.startsWith("address.")) {
      const addressField = name.split(".")[1]
      setFormData(prev => ({
        ...prev,
        address: {
          ...prev.address,
          [addressField]: value
        }
      }))
      setValue(`address.${addressField}`, value)
    } else {
      setFormData(prev => ({ ...prev, [name]: value }))
      setValue(name, value)
    }

    // Clear error when user types
    if (errors[name]) {
      setError(name, { message: "" })
    }
  }

  const onSubmit = async (data) => {
    setIsLoading(true)
    try {
      // Handle ID image upload
      const file = data.idImage;
      if (!file) {
        toast.error("Please upload an ID image");
        return;
      }

      // Convert file to base64
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          // Create user data with the base64 image
          const userData = {
            ...data,
            name: `${data.firstName} ${data.middleName ? data.middleName + ' ' : ''}${data.lastName}`,
            status: "pending",
            avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(data.firstName + ' ' + data.lastName)}&background=random`,
            createdAt: new Date().toISOString(),
            idImage: e.target.result // Store the base64 image directly
          }

          // Save the signup request
          const signupResponse = await axios.post("http://localhost:3001/signup-requests", userData);

          if (signupResponse.status === 201) {
            toast.success("Registration successful! Please wait for admin approval.")
            navigate("/login")
          }
        } catch (error) {
          console.error('Error saving signup request:', error);
          toast.error('Failed to save signup request. Please try again.');
        }
      };

      reader.onerror = () => {
        toast.error('Error reading file. Please try again.');
      };

      // Read the file as base64
      reader.readAsDataURL(file);

    } catch (error) {
      console.error("Registration error:", error)
      toast.error(
        error.response?.data?.message || "Registration failed. Please try again."
      )
    } finally {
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
          <h1 className="text-4xl font-extrabold tracking-tight drop-shadow-lg text-center animate-fade-in-up">Join GymFit Today</h1>
          <p className="text-lg font-medium text-primary-foreground/90 text-center max-w-xs animate-fade-in-up">"Start your fitness journey. Every signup is a step closer to your goals!"</p>
          <div className="hidden md:block mt-8 animate-bounce-slow">
            <Dumbbell className="w-16 h-16 text-primary-foreground/40" />
          </div>
        </div>
      </div>

      {/* Right Panel: Register Card */}
      <div className="flex-1 flex items-center justify-center bg-background/80 p-4 md:p-12">
        <div className="w-full max-w-2xl animate-fade-in-up">
          <Card className="w-full shadow-[0_4px_32px_0_rgba(229,57,53,0.25)] border border-primary/30 bg-card/90 backdrop-blur-lg animate-fade-in-up">
            <CardHeader className="space-y-2 text-center pb-4">
              <span className="inline-block mb-2"><span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white border border-primary-dark shadow-sm">Create an account</span></span>
              <CardTitle className="text-3xl font-bold tracking-tight text-foreground">Create an account</CardTitle>
              <CardDescription className="text-base">Enter your information to create your GymFit account</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name</Label>
                    <Input
                      id="firstName"
                      {...formRegister("firstName")}
                      placeholder="John"
                      value={formData.firstName}
                      onChange={handleChange}
                      required
                      className="h-10 input-focus-effect"
                    />
                    {errors.firstName && <p className="text-sm text-destructive mt-1 animate-fade-in">{errors.firstName.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="middleName">Middle Name</Label>
                    <Input
                      id="middleName"
                      {...formRegister("middleName")}
                      placeholder="Smith"
                      value={formData.middleName}
                      onChange={handleChange}
                      className="h-10 input-focus-effect"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input
                      id="lastName"
                      {...formRegister("lastName")}
                      placeholder="Doe"
                      value={formData.lastName}
                      onChange={handleChange}
                      required
                      className="h-10 input-focus-effect"
                    />
                    {errors.lastName && <p className="text-sm text-destructive mt-1 animate-fade-in">{errors.lastName.message}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="username">Username</Label>
                    <Input
                      id="username"
                      {...formRegister("username")}
                      placeholder="johndoe"
                      value={formData.username}
                      onChange={handleChange}
                      required
                      className="h-10 input-focus-effect"
                    />
                    {errors.username && <p className="text-sm text-destructive mt-1 animate-fade-in">{errors.username.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      {...formRegister("email")}
                      type="email"
                      placeholder="name@example.com"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className="h-10 input-focus-effect"
                    />
                    {errors.email && <p className="text-sm text-destructive mt-1 animate-fade-in">{errors.email.message}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="birthday">Birthday</Label>
                    <Input
                      id="birthday"
                      {...formRegister("birthday")}
                      type="date"
                      value={formData.birthday}
                      onChange={handleChange}
                      required
                      className="h-10 input-focus-effect"
                    />
                    {errors.birthday && <p className="text-sm text-destructive mt-1 animate-fade-in">{errors.birthday.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="mobileNumber">Mobile Number</Label>
                    <Input
                      id="mobileNumber"
                      {...formRegister("mobileNumber")}
                      placeholder="09XXXXXXXXX"
                      value={formData.mobileNumber}
                      onChange={handleChange}
                      required
                      className="h-10 input-focus-effect"
                    />
                    {errors.mobileNumber && <p className="text-sm text-destructive mt-1 animate-fade-in">{errors.mobileNumber.message}</p>}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Address</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="street">Street</Label>
                      <Input
                        id="street"
                        {...formRegister("address.street")}
                        placeholder="123 Main Street"
                        value={formData.address.street}
                        onChange={handleChange}
                        required
                        className="h-10 input-focus-effect"
                      />
                      {errors.address && <p className="text-sm text-destructive mt-1 animate-fade-in">{errors.address.message}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="barangay">Barangay</Label>
                      <Input
                        id="barangay"
                        {...formRegister("address.barangay")}
                        placeholder="Barangay Name"
                        value={formData.address.barangay}
                        onChange={handleChange}
                        required
                        className="h-10 input-focus-effect"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 mt-4">
                    <div className="space-y-2">
                      <Label htmlFor="city">City</Label>
                      <Input
                        id="city"
                        {...formRegister("address.city")}
                        placeholder="City Name"
                        value={formData.address.city}
                        onChange={handleChange}
                        required
                        className="h-10 input-focus-effect"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="province">Province</Label>
                      <Input
                        id="province"
                        {...formRegister("address.province")}
                        placeholder="Province Name"
                        value={formData.address.province}
                        onChange={handleChange}
                        required
                        className="h-10 input-focus-effect"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="zipCode">Zip Code</Label>
                      <Input
                        id="zipCode"
                        {...formRegister("address.zipCode")}
                        placeholder="1234"
                        value={formData.address.zipCode}
                        onChange={handleChange}
                        required
                        className="h-10 input-focus-effect"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        {...formRegister("password")}
                        type={showPassword ? "text" : "password"}
                        value={formData.password}
                        onChange={handleChange}
                        required
                        className="h-10 input-focus-effect"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      >
                        {showPassword ? (
                          <EyeOff className="h-5 w-5 text-gray-400" />
                        ) : (
                          <Eye className="h-5 w-5 text-gray-400" />
                        )}
                      </button>
                    </div>
                    {errors.password && <p className="text-sm text-destructive mt-1 animate-fade-in">{errors.password.message}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirm Password</Label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        {...formRegister("confirmPassword")}
                        type={showConfirmPassword ? "text" : "password"}
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        required
                        className="h-10 input-focus-effect"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-5 w-5 text-gray-400" />
                        ) : (
                          <Eye className="h-5 w-5 text-gray-400" />
                        )}
                      </button>
                    </div>
                    {errors.confirmPassword && <p className="text-sm text-destructive mt-1 animate-fade-in">{errors.confirmPassword.message}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="idImage">ID Card Image</Label>
                    <Input
                      id="idImage"
                      type="file"
                      accept="image/jpeg,image/png,image/jpg"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          // Only validate file size and type
                          if (file.size > 5 * 1024 * 1024) {
                            toast.error("File size must be less than 5MB");
                            e.target.value = '';
                            return;
                          }
                          if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
                            toast.error("Only .jpg, .jpeg, and .png files are allowed");
                            e.target.value = '';
                            return;
                          }
                        }
                        setFormData(prev => ({ ...prev, idImage: file }));
                        setValue('idImage', file);
                      }}
                      className="h-10 input-focus-effect"
                    />
                    {errors.idImage && <p className="text-sm text-destructive mt-1 animate-fade-in">{errors.idImage.message}</p>}
                    <p className="text-xs text-muted-foreground">
                      Upload a clear image of your valid ID (max 5MB).<br />
                      Supported formats: JPG, JPEG, PNG<br />
                      Accepted IDs: National ID, Driver's License, Passport, or Student's ID (if minor)
                    </p>
                  </div>
                </div>

                <Button type="submit" className="w-full h-11 shadow-md btn-hover-effect" disabled={isLoading}>
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <svg
                        className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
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
                      Creating account...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <UserPlus className="h-4 w-4" />
                      Create account
                    </span>
                  )}
                </Button>
              </form>
            </CardContent>
            <CardFooter className="flex justify-center pb-6">
              <p className="text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link to="/login" className="text-primary hover:underline font-medium">
                  Sign in
                </Link>
              </p>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default Register
