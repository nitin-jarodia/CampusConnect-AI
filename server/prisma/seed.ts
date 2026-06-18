import { PrismaClient, Role } from "@prisma/client";
import { hashPassword } from "../src/lib/auth.js";

const prisma = new PrismaClient();
const passwordHash = await hashPassword("password123");

function list(items: string[]) {
  return JSON.stringify(items);
}

async function main() {
  await prisma.notification.deleteMany();
  await prisma.recommendation.deleteMany();
  await prisma.resumeReport.deleteMany();
  await prisma.companyApplication.deleteMany();
  await prisma.eventBookmark.deleteMany();
  await prisma.eventRegistration.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.company.deleteMany();
  await prisma.event.deleteMany();
  await prisma.profile.deleteMany();
  await prisma.user.deleteMany();

  const [student, organizer, placement, admin] = await Promise.all([
    prisma.user.create({
      data: {
        name: "Aarav Sharma",
        email: "student@campusconnect.ai",
        passwordHash,
        role: Role.STUDENT,
        profile: {
          create: {
            branch: "Computer Science",
            year: 3,
            cgpa: 8.4,
            backlogs: 0,
            interests: list(["AI", "Web Development", "Hackathons", "Career Prep"]),
            skills: list(["JavaScript", "React", "Node.js", "Git", "SQL"]),
            projects: list(["Campus event recommender", "Placement tracker dashboard"]),
            certifications: list(["React Developer Foundations"]),
            targetRole: "Software Engineer",
            completion: 92
          }
        }
      }
    }),
    prisma.user.create({
      data: {
        name: "Innovation Club",
        email: "organizer@campusconnect.ai",
        passwordHash,
        role: Role.ORGANIZER
      }
    }),
    prisma.user.create({
      data: {
        name: "Placement Cell",
        email: "placement@campusconnect.ai",
        passwordHash,
        role: Role.PLACEMENT_ADMIN
      }
    }),
    prisma.user.create({
      data: {
        name: "Campus Admin",
        email: "admin@campusconnect.ai",
        passwordHash,
        role: Role.SUPER_ADMIN
      }
    })
  ]);

  const eventData = [
    {
      title: "AI Career Sprint",
      category: "Workshop",
      club: "AI Society",
      description: "Hands-on workshop to map AI roles, build a project roadmap, and prepare for campus AI internships.",
      venue: "Innovation Lab",
      startsAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      endsAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
      seats: 80,
      branchEligibility: list(["Computer Science", "Information Technology", "Electronics"]),
      minYear: 2,
      maxYear: 4,
      tags: list(["AI", "Machine Learning", "Career Prep"])
    },
    {
      title: "Full-Stack Product Hackathon",
      category: "Hackathon",
      club: "Developer Student Club",
      description: "Build a startup-style campus product with mentors from alumni founders and placement teams.",
      venue: "Main Auditorium",
      startsAt: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000),
      endsAt: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000),
      seats: 120,
      branchEligibility: list(["Computer Science", "Information Technology"]),
      minYear: 1,
      maxYear: 4,
      tags: list(["Web Development", "Hackathons", "React", "Node.js"])
    },
    {
      title: "Resume Clinic with Alumni",
      category: "Career",
      club: "Placement Cell",
      description: "Get your resume reviewed by recent alumni and learn how to present projects for company drives.",
      venue: "Seminar Hall B",
      startsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      endsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000 + 90 * 60 * 1000),
      seats: 60,
      branchEligibility: list([]),
      minYear: 2,
      maxYear: 4,
      tags: list(["Career Prep", "Resume", "Communication"])
    }
  ];

  const events = await Promise.all(
    eventData.map((data) =>
      prisma.event.create({
        data: {
          ...data,
          organizerId: organizer.id
        }
      })
    )
  );

  const companyData = [
    {
      name: "NovaTech Labs",
      role: "Software Engineer Intern",
      packageLpa: 12,
      location: "Bengaluru",
      deadline: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000),
      description: "Product engineering internship for students who can build reliable web applications and learn quickly.",
      processStages: list(["Online assessment", "Technical interview", "Managerial discussion"]),
      eligibleBranches: list(["Computer Science", "Information Technology"]),
      minCgpa: 7.5,
      maxBacklogs: 0,
      requiredSkills: list(["JavaScript", "React", "Node.js", "SQL", "Git"])
    },
    {
      name: "InsightWorks",
      role: "Data Analyst",
      packageLpa: 9.5,
      location: "Hyderabad",
      deadline: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000),
      description: "Analytics role focused on dashboards, SQL analysis, and business recommendations.",
      processStages: list(["Aptitude test", "SQL case", "HR round"]),
      eligibleBranches: list(["Computer Science", "Information Technology", "Electronics"]),
      minCgpa: 7,
      maxBacklogs: 1,
      requiredSkills: list(["Python", "SQL", "Data Analysis", "Communication"])
    },
    {
      name: "CloudBridge",
      role: "Backend Developer",
      packageLpa: 14,
      location: "Pune",
      deadline: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
      description: "Backend engineering drive for API design, databases, and cloud-ready services.",
      processStages: list(["Coding round", "API design round", "Final interview"]),
      eligibleBranches: list(["Computer Science"]),
      minCgpa: 8,
      maxBacklogs: 0,
      requiredSkills: list(["Node.js", "Express", "SQL", "Docker", "System Design"])
    }
  ];

  const companies = await Promise.all(companyData.map((data) => prisma.company.create({ data })));

  await prisma.eventRegistration.create({ data: { userId: student.id, eventId: events[0].id } });
  await prisma.eventBookmark.create({ data: { userId: student.id, eventId: events[1].id } });
  await prisma.companyApplication.create({ data: { userId: student.id, companyId: companies[0].id } });
  await prisma.resumeReport.create({
    data: {
      userId: student.id,
      fileName: "aarav-resume.pdf",
      score: 78,
      extractedSkills: list(["JavaScript", "React", "Node.js", "SQL", "Git"]),
      missingSections: list(["Experience"]),
      strengths: list(["Strong full-stack project alignment.", "Skills match several campus software roles."]),
      improvements: list(["Add measurable impact for projects.", "Include internship or open-source experience if available."]),
      targetRole: "Software Engineer"
    }
  });
  await prisma.notification.createMany({
    data: [
      {
        userId: student.id,
        type: "PLACEMENT",
        title: "New eligible drive",
        message: "NovaTech Labs is open and matches your software engineering profile.",
        actionUrl: `/placements/${companies[0].id}`
      },
      {
        userId: student.id,
        type: "EVENT",
        title: "Event reminder",
        message: "AI Career Sprint starts soon. Review the prep checklist.",
        actionUrl: `/events/${events[0].id}`
      }
    ]
  });

  await prisma.announcement.create({
    data: {
      authorId: placement.id,
      audience: "STUDENTS",
      title: "Placement readiness week",
      body: "Update your profile, resume, and skill plan before upcoming drives."
    }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
    console.log("CampusConnect AI seed data created.");
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
