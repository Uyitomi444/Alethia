import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    // 1. Fetch all intake sessions that are 'PENDING'
    const queue = await prisma.intakeSession.findMany({
      where: {
        status: 'PENDING',
      },
      include: {
        officer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            badgeNumber: true,
            unitCommand: true,
            rank: true,
          }
        },
        aiScoringOutputs: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      },
      orderBy: {
        createdAt: 'asc' // Oldest first
      }
    });

    // 2. Format the payload for the frontend
    const formattedQueue = queue.map(session => ({
      id: session.id,
      officerName: `${session.officer.firstName} ${session.officer.lastName}`,
      badgeNumber: session.officer.badgeNumber,
      unitCommand: session.officer.unitCommand,
      rank: session.officer.rank,
      priorityTier: session.priorityTier,
      submissionDate: session.createdAt.toISOString().split('T')[0],
      aiSummary: session.aiScoringOutputs[0]?.rubricMappedSummary || null
    }));

    // Sort URGENT first, then ELEVATED, then ROUTINE
    const tierWeight = { URGENT: 3, ELEVATED: 2, ROUTINE: 1, UNKNOWN: 0 };
    formattedQueue.sort((a, b) => 
      (tierWeight[b.priorityTier as keyof typeof tierWeight] || 0) - 
      (tierWeight[a.priorityTier as keyof typeof tierWeight] || 0)
    );

    return NextResponse.json({ queue: formattedQueue });
    
  } catch (error: any) {
    console.error("Queue fetch error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
