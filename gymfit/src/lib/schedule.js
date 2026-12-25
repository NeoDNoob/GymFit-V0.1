export const sameId = (a, b) => String(a) === String(b)

const addHour = (t) => {
  const [h, ...rest] = t.split(":")
  return [String(Math.min(Number(h) + 1, 23)).padStart(2, "0"), ...rest].join(":")
}

// Older records use different field names (time / trainorId / clientId). Return only what is missing.
export const missingFields = (a) => {
  const patch = {}
  const start = a.startTime || a.time
  if (start) {
    if (!a.startTime) patch.startTime = start
    if (!a.time) patch.time = start
    if (!a.endTime) patch.endTime = addHour(start)
  }
  if (a.trainerId == null && a.trainorId != null) patch.trainerId = a.trainorId
  if (a.traineeId == null && a.clientId != null) patch.traineeId = a.clientId
  return patch
}

export const normalize = (a) => ({ ...a, ...missingFields(a) })

// "HH:mm" and "HH:mm:ss" both compare correctly once cut to HH:mm
const hm = (t) => String(t).slice(0, 5)

export const overlaps = (a, b) =>
  a.date === b.date && hm(a.startTime) < hm(b.endTime) && hm(a.endTime) > hm(b.startTime)

// One booking per time slot for the whole gym. Pending requests hold their slot.
export const findConflict = (existing, next) =>
  existing
    .map(normalize)
    .filter((a) => !["cancelled", "declined", "completed"].includes(a.status))
    .find((a) => !sameId(a.id, next.id) && overlaps(a, next))

export const startsInFuture = (a) => new Date(`${a.date}T${a.startTime}`) > new Date()