-- CreateTable
CREATE TABLE "ClassroomEngagement" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "classLevel" "ClassLevel" NOT NULL,
    "block" TEXT,
    "date" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClassroomEngagement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ClassroomEngagement_studentId_idx" ON "ClassroomEngagement"("studentId");

-- CreateIndex
CREATE INDEX "ClassroomEngagement_date_idx" ON "ClassroomEngagement"("date");

-- CreateIndex
CREATE INDEX "ClassroomEngagement_batchId_idx" ON "ClassroomEngagement"("batchId");
