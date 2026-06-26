/*
  Warnings:

  - You are about to drop the column `className` on the `Student` table. All the data in the column will be lost.
  - You are about to drop the column `fullName` on the `Student` table. All the data in the column will be lost.
  - You are about to drop the column `section` on the `Student` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[gradeId,sectionId,rollNumber]` on the table `Student` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `gradeId` to the `Student` table without a default value. This is not possible if the table is not empty.
  - Added the required column `sectionId` to the `Student` table without a default value. This is not possible if the table is not empty.
  - Changed the type of `rollNumber` on the `Student` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- DropIndex
DROP INDEX "Student_className_section_rollNumber_key";

-- AlterTable
ALTER TABLE "Student" DROP COLUMN "className",
DROP COLUMN "fullName",
DROP COLUMN "section",
ADD COLUMN     "gradeId" TEXT NOT NULL,
ADD COLUMN     "isPresent" BOOLEAN,
ADD COLUMN     "sectionId" TEXT NOT NULL,
DROP COLUMN "rollNumber",
ADD COLUMN     "rollNumber" INTEGER NOT NULL;

-- CreateTable
CREATE TABLE "Grade" (
    "id" TEXT NOT NULL,
    "name" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Grade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GradeSection" (
    "id" TEXT NOT NULL,
    "gradeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "studentCount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GradeSection_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Grade_name_key" ON "Grade"("name");

-- CreateIndex
CREATE UNIQUE INDEX "GradeSection_gradeId_name_key" ON "GradeSection"("gradeId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Student_gradeId_sectionId_rollNumber_key" ON "Student"("gradeId", "sectionId", "rollNumber");

-- AddForeignKey
ALTER TABLE "GradeSection" ADD CONSTRAINT "GradeSection_gradeId_fkey" FOREIGN KEY ("gradeId") REFERENCES "Grade"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Student" ADD CONSTRAINT "Student_gradeId_fkey" FOREIGN KEY ("gradeId") REFERENCES "Grade"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Student" ADD CONSTRAINT "Student_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "GradeSection"("id") ON DELETE CASCADE ON UPDATE CASCADE;
