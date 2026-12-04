let storedCookies = {}

export function setCookies(cookies) {
  storedCookies = { ...cookies }
  if (typeof process !== 'undefined' && process.env) {
    process.env.SURYADENTAL_COOKIES = JSON.stringify(cookies)
  }
}

export function getCookies() {
  if (Object.keys(storedCookies).length > 0) {
    return storedCookies
  }

  if (typeof process !== 'undefined' && process.env.SURYADENTAL_COOKIES) {
    try {
      return JSON.parse(process.env.SURYADENTAL_COOKIES)
    } catch (e) {
      return null
    }
  }

  return null
}

export function hasCookies() {
  const cookies = getCookies()
  return cookies && Object.keys(cookies).length > 0
}
