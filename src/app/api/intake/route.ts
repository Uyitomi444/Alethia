import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { evaluateIntakeSession } from '@/services/aiScoring';

export async function POST(request: Request) {
  try {
    const data = await request.json();

    // Dynamically grab the first officer to satisfy foreign key constraints in the prototype
    let officer = await prisma.officer.findFirst();
    if (!officer) {
      // Create dummy User, Agency, and Officer if the DB is completely empty
      const dummyUser = await prisma.user.create({
        data: {
          email: 'officer@example.com',
          passwordHash: 'dummy',
          role: 'OFFICER'
        }
      });
      const dummyAgency = await prisma.agency.create({
        data: {
          name: 'Prototype Agency',
          type: 'GOVERNMENT'
        }
      });
      officer = await prisma.officer.create({
        data: {
          userId: dummyUser.id,
          agencyId: dummyAgency.id,
          firstName: 'Prototype',
          lastName: 'Officer',
          badgeNumber: 'PRT-111',
          rank: 'Inspector',
          unitCommand: 'RRS'
        }
      });
    }

    // 1. Create the IntakeSession in the Database
    const session = await prisma.intakeSession.create({
      data: {
        officerId: officer.id,
        status: 'COMPLETED', // Ready for AI triage
        selfReportResponses: data.selfReportAnswers || {},
        officerPreInterviewNotes: data.preInterviewNotes || {},
      }
    });

    // 2. Trigger the strict AI Scoring Service (This handles the immutable logging and updates the session Priority Tier)
    await evaluateIntakeSession(session.id);

    return NextResponse.json({ success: true, sessionId: session.id }, { status: 201 });
    
  } catch (error: any) {
    console.error("Intake submission error:", error);
    
    // Check if it's a database connection/schema error
    if (error.message && error.message.includes("PrismaClientInitializationError") || error.message.includes("does not exist")) {
      return NextResponse.json({ 
        success: false, 
        error: "Database is not connected or tables are missing. On Vercel, ensure DATABASE_URL is set and run `npx prisma db push`." 
      }, { status: 500 });
    }

    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
