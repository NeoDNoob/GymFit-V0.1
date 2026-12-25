"use client"

import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { LogOut } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "../../contexts/AuthContext"

const MIN_PASSWORD_LENGTH = 6

const Settings = () => {
  const { user, updateUser, changePassword, logout } = useAuth()
  const navigate = useNavigate()

  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" })
  const [errors, setErrors] = useState({})
  const [savingPassword, setSavingPassword] = useState(false)
  const [savingPrefs, setSavingPrefs] = useState(false)

  const chatToasts = user?.settings?.chatToasts !== false

  const handlePasswordInput = (e) => {
    const { name, value } = e.target
    setPasswords((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    const next = {}
    if (!passwords.current) next.current = "Enter your current password"
    if (passwords.next.length < MIN_PASSWORD_LENGTH) next.next = `Use at least ${MIN_PASSWORD_LENGTH} characters`
    else if (passwords.next === passwords.current) next.next = "Choose a password different from your current one"
    if (passwords.confirm !== passwords.next) next.confirm = "Passwords don't match"
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSavingPassword(true)
    const ok = await changePassword(passwords.current, passwords.next)
    setSavingPassword(false)
    if (ok) setPasswords({ current: "", next: "", confirm: "" })
  }

  const handleChatToastsChange = async (e) => {
    setSavingPrefs(true)
    const ok = await updateUser({ settings: { ...(user?.settings || {}), chatToasts: e.target.checked } })
    setSavingPrefs(false)
    if (ok) toast.success("Notification preference saved")
  }

  const handleLogout = () => {
    logout()
    navigate("/login")
  }

  if (!user) return null

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-1">
        <h2 className="text-3xl font-bold tracking-tight">Settings</h2>
        <p className="text-muted-foreground">Manage your password and notifications.</p>
      </div>

      <div className="grid max-w-3xl gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Change password</CardTitle>
            <CardDescription>Enter your current password to set a new one.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
              <div className="grid gap-2">
                <Label htmlFor="current">Current password</Label>
                <Input
                  id="current"
                  name="current"
                  type="password"
                  autoComplete="current-password"
                  value={passwords.current}
                  onChange={handlePasswordInput}
                  aria-invalid={!!errors.current}
                />
                {errors.current && <p className="text-xs text-destructive">{errors.current}</p>}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="next">New password</Label>
                  <Input
                    id="next"
                    name="next"
                    type="password"
                    autoComplete="new-password"
                    value={passwords.next}
                    onChange={handlePasswordInput}
                    aria-invalid={!!errors.next}
                  />
                  {errors.next && <p className="text-xs text-destructive">{errors.next}</p>}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="confirm">Confirm new password</Label>
                  <Input
                    id="confirm"
                    name="confirm"
                    type="password"
                    autoComplete="new-password"
                    value={passwords.confirm}
                    onChange={handlePasswordInput}
                    aria-invalid={!!errors.confirm}
                  />
                  {errors.confirm && <p className="text-xs text-destructive">{errors.confirm}</p>}
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={savingPassword}>
                  {savingPassword ? "Updating..." : "Update password"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>Unread messages still appear in the sidebar badge either way.</CardDescription>
          </CardHeader>
          <CardContent>
            <label htmlFor="chatToasts" className="flex cursor-pointer items-start gap-3">
              <input
                id="chatToasts"
                type="checkbox"
                checked={chatToasts}
                disabled={savingPrefs}
                onChange={handleChatToastsChange}
                className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
              />
              <span>
                <span className="block text-sm font-medium">Pop-up for new chat messages</span>
                <span className="block text-sm text-muted-foreground">
                  Show a notification in the corner when someone messages you.
                </span>
              </span>
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sign out</CardTitle>
            <CardDescription>You're signed in as {user.username}.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default Settings