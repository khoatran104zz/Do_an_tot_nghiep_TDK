import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { visitorService } from '@/modules/visitor/visitor.service';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const allowedRoles = ['MANAGER', 'STAFF_SECURITY', 'STAFF_RECEPTIONIST'];
    if (!allowedRoles.includes(session.user.role)) {
      return NextResponse.json({ error: 'Bạn không có quyền check-out khách' }, { status: 403 });
    }
    const pass = await visitorService.checkOutVisitor(id, {
      id: session.user.id,
      email: session.user.email || '',
      role: session.user.role,
      fullName: session.user.name,
    });
    return NextResponse.json({ success: true, data: pass });
  } catch (error: any) {
    console.error('Error checking out visitor:', error);
    return NextResponse.json(
      { error: error.message || 'Lỗi khi check-out khách' },
      { status: error.message?.includes('quyền') ? 403 : 400 }
    );
  }
}
