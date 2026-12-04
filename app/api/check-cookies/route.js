export async function GET(request) {
  const cookies = process.env.SURYADENTAL_COOKIES

  if (cookies) {
    try {
      const parsed = JSON.parse(cookies)
      return Response.json({
        configured: true,
        count: Object.keys(parsed).length,
      })
    } catch {
      return Response.json({
        configured: false,
        count: 0,
      })
    }
  }

  return Response.json({
    configured: false,
    count: 0,
  })
}
