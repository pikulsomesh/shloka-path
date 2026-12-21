const KEY = 'shloka-path-welcomed'

function wasWelcomed(): boolean {
  try {
    return localStorage.getItem(KEY) !== null
  } catch {
    return false // Storage is blocked.
  }
}

class Welcome {
  open = $state(!wasWelcomed())

  close() {
    this.open = false
    try {
      localStorage.setItem(KEY, 'yes')
    } catch {
      // Storage is blocked, so the welcome shows again next time.
    }
  }
}

export const welcome = new Welcome()
