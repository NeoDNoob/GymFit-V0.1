"use client"

import { useEffect, useRef, useState } from "react"
import { format } from "date-fns"
import { Camera, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "../../contexts/AuthContext"

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const roleLabel = (role) => {
  switch ((role || "").toLowerCase()) {
    case "trainee":
    case "client":
      return "Trainee"
    case "trainor":
    case "trainer":
      return "Trainer"
    case "admin":
      return "Admin"
    case "owner":
      return "Owner"
    default:
      return role || "User"
  }
}

// Center-crop to a square and shrink, so the avatar stays small enough to store in db.json
const toSquareAvatar = (file, size = 256) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => {
      const img = new Image()
      img.onerror = reject
      img.onload = () => {
        const side = Math.min(img.width, img.height)
        const canvas = document.createElement("canvas")
        canvas.width = size
        canvas.height = size
        canvas
          .getContext("2d")
          .drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size)
        resolve(canvas.toDataURL("image/jpeg", 0.85))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })

const Profile = () => {
  const { user, updateUser } = useAuth()
  const fileInputRef = useRef(null)

  const fromUser = () => ({
    name: user?.name || "",
    username: user?.username || "",
    email: user?.email || "",
    phone: user?.phone || "",
  })

  const [form, setForm] = useState(fromUser)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  // Re-sync if the user record changes elsewhere (e.g. after saving)
  useEffect(() => {
    setForm(fromUser())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.name, user?.username, user?.email, user?.phone])

  const dirty = Object.keys(form).some((key) => form[key] !== (user?.[key] || ""))

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  const validate = () => {
    const next = {}
    if (!form.name.trim()) next.name = "Enter your full name"
    if (!form.username.trim()) next.username = "Enter a username"
    else if (/\s/.test(form.username.trim())) next.username = "Usernames can't contain spaces"
    if (!form.email.trim()) next.email = "Enter your email address"
    else if (!EMAIL_PATTERN.test(form.email.trim())) next.email = "Enter a valid email address"
    if (form.phone && !/^[0-9+()\-\s]{7,20}$/.test(form.phone.trim())) next.phone = "Enter a valid phone number"
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setSaving(true)
    const ok = await updateUser({
      name: form.name.trim(),
      username: form.username.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
    })
    setSaving(false)
    if (ok) toast.success("Profile updated")
  }

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file")
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error("Photo must be smaller than 5 MB")
      return
    }
    setUploading(true)
    try {
      const avatar = await toSquareAvatar(file)
      const ok = await updateUser({ avatar })
      if (ok) toast.success("Photo updated")
    } catch (error) {
      console.error("Avatar error:", error)
      toast.error("Couldn't read that image")
    } finally {
      setUploading(false)
    }
  }

  const handleRemoveAvatar = async () => {
    setUploading(true)
    const ok = await updateUser({ avatar: "" })
    setUploading(false)
    if (ok) toast.success("Photo removed")
  }

  if (!user) return null

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-1">
        <h2 className="text-3xl font-bold tracking-tight">Profile</h2>
        <p className="text-muted-foreground">Update how you appear to trainers, members and staff.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardContent className="flex flex-col items-center gap-4 pt-6 text-center">
            <Avatar className="h-28 w-28">
              <AvatarImage src={user.avatar || user.photoURL} alt={user.name} />
              <AvatarFallback className="text-3xl">{user.name?.charAt(0) || user.email?.charAt(0)}</AvatarFallback>
            </Avatar>

            <div>
              <p className="text-lg font-semibold">{user.name}</p>
              <p className="text-sm text-muted-foreground">@{user.username}</p>
              <Badge variant="outline" className="mt-2">
                {roleLabel(user.role)}
              </Badge>
            </div>

            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={uploading} onClick={() => fileInputRef.current?.click()}>
                <Camera className="mr-2 h-4 w-4" />
                {uploading ? "Saving..." : "Change photo"}
              </Button>
              {user.avatar && (
                <Button variant="ghost" size="sm" disabled={uploading} onClick={handleRemoveAvatar}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Remove
                </Button>
              )}
            </div>

            {user.createdAt && (
              <p className="text-xs text-muted-foreground">Member since {format(new Date(user.createdAt), "MMMM d, yyyy")}</p>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Personal information</CardTitle>
            <CardDescription>Your username is what you use to sign in.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="name">Full name</Label>
                  <Input id="name" name="name" value={form.name} onChange={handleChange} aria-invalid={!!errors.name} />
                  {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    name="username"
                    value={form.username}
                    onChange={handleChange}
                    autoComplete="username"
                    aria-invalid={!!errors.username}
                  />
                  {errors.username && <p className="text-xs text-destructive">{errors.username}</p>}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    aria-invalid={!!errors.email}
                  />
                  {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="phone">Phone (optional)</Label>
                  <Input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+63 900 000 0000"
                    aria-invalid={!!errors.phone}
                  />
                  {errors.phone && <p className="text-xs text-destructive">{errors.phone}</p>}
                </div>
              </div>

              <div className="grid gap-2 sm:max-w-[50%]">
                <Label htmlFor="role">Role</Label>
                <Input id="role" value={roleLabel(user.role)} disabled readOnly />
                <p className="text-xs text-muted-foreground">Only an admin or owner can change your role.</p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" disabled={!dirty || saving} onClick={() => { setForm(fromUser()); setErrors({}) }}>
                  Discard changes
                </Button>
                <Button type="submit" disabled={!dirty || saving}>
                  {saving ? "Saving..." : "Save changes"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default Profile