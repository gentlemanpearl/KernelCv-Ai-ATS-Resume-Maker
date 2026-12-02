import { NextRequest, NextResponse } from 'next/server'
import { cancelUpiOrder } from '@/lib/upi-gateway'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const orderId = typeof body?.orderId === 'string' ? body.orderId.trim() : ''

    if (!orderId) {
      return NextResponse.json({ error: 'orderId is required.' }, { status: 400 })
    }

    const result = await cancelUpiOrder(orderId)
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, order: result.order || undefined },
        { status: result.code }
      )
    }

    return NextResponse.json({
      success: true,
      orderId,
      status: result.order?.status || 'CANCELLED',
    })
  } catch (error) {
    console.error('UPI cancel order error:', error)
    return NextResponse.json({ error: 'Failed to cancel UPI order session.' }, { status: 500 })
  }
}
