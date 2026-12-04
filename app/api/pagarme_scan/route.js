export async function POST() {
  return Response.json(
    { error: 'Validação de cartões não está implementada neste deploy.' },
    { status: 501 }
  )
}
