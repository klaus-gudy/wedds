-- CreateEnum
CREATE TYPE "TenantRole" AS ENUM ('OWNER', 'ADMIN');

-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('WEDDING', 'SENDOFF', 'KITCHEN_PARTY', 'ENGAGEMENT', 'BIRTHDAY', 'FUNERAL', 'OTHER');

-- CreateEnum
CREATE TYPE "EventRole" AS ENUM ('OWNER', 'ADMIN', 'TREASURER', 'MEMBER');

-- CreateEnum
CREATE TYPE "Side" AS ENUM ('BRIDE', 'GROOM');

-- CreateEnum
CREATE TYPE "CardType" AS ENUM ('SINGLE', 'DOUBLE', 'VIP');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('MPESA', 'MIXX', 'AIRTEL', 'HALOPESA', 'CASH', 'BANK');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "phoneNumber" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tenant" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tenant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TenantMember" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "role" "TenantRole" NOT NULL DEFAULT 'ADMIN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TenantMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Event" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "type" "EventType" NOT NULL DEFAULT 'WEDDING',
    "name" TEXT NOT NULL,
    "eventDate" DATE NOT NULL,
    "venue" TEXT NOT NULL DEFAULT '',
    "target" INTEGER NOT NULL DEFAULT 0,
    "currency" CHAR(3) NOT NULL DEFAULT 'TZS',
    "paymentInstructions" TEXT NOT NULL DEFAULT '',
    "nextReceiptNo" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventMember" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "userId" UUID,
    "name" TEXT NOT NULL,
    "phoneNumber" TEXT,
    "role" "EventRole" NOT NULL DEFAULT 'MEMBER',
    "inviteTokenHash" TEXT,
    "invitedAt" TIMESTAMP(3),
    "joinedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contributor" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "phoneNumber" TEXT,
    "side" "Side",
    "relation" TEXT NOT NULL DEFAULT '',
    "ownerId" UUID,
    "cardType" "CardType",
    "cardIssuedAt" TIMESTAMP(3),
    "note" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Contributor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pledge" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "contributorId" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Pledge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "contributorId" UUID NOT NULL,
    "receiptNo" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "reference" TEXT NOT NULL DEFAULT '',
    "receivedById" UUID,
    "paidOn" DATE NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_phoneNumber_key" ON "User"("phoneNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Tenant_slug_key" ON "Tenant"("slug");

-- CreateIndex
CREATE INDEX "TenantMember_userId_idx" ON "TenantMember"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "TenantMember_tenantId_userId_key" ON "TenantMember"("tenantId", "userId");

-- CreateIndex
CREATE INDEX "Event_tenantId_eventDate_idx" ON "Event"("tenantId", "eventDate");

-- CreateIndex
CREATE UNIQUE INDEX "Event_id_tenantId_key" ON "Event"("id", "tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "EventMember_inviteTokenHash_key" ON "EventMember"("inviteTokenHash");

-- CreateIndex
CREATE INDEX "EventMember_tenantId_idx" ON "EventMember"("tenantId");

-- CreateIndex
CREATE INDEX "EventMember_userId_idx" ON "EventMember"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "EventMember_eventId_userId_key" ON "EventMember"("eventId", "userId");

-- CreateIndex
CREATE INDEX "Contributor_eventId_name_idx" ON "Contributor"("eventId", "name");

-- CreateIndex
CREATE INDEX "Contributor_tenantId_idx" ON "Contributor"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "Contributor_id_eventId_tenantId_key" ON "Contributor"("id", "eventId", "tenantId");

-- CreateIndex
CREATE INDEX "Pledge_contributorId_idx" ON "Pledge"("contributorId");

-- CreateIndex
CREATE INDEX "Pledge_eventId_idx" ON "Pledge"("eventId");

-- CreateIndex
CREATE INDEX "Pledge_tenantId_idx" ON "Pledge"("tenantId");

-- CreateIndex
CREATE INDEX "Payment_contributorId_idx" ON "Payment"("contributorId");

-- CreateIndex
CREATE INDEX "Payment_eventId_paidOn_idx" ON "Payment"("eventId", "paidOn");

-- CreateIndex
CREATE INDEX "Payment_tenantId_idx" ON "Payment"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_eventId_receiptNo_key" ON "Payment"("eventId", "receiptNo");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_eventId_method_reference_key" ON "Payment"("eventId", "method", "reference") WHERE (reference <> '');

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TenantMember" ADD CONSTRAINT "TenantMember_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TenantMember" ADD CONSTRAINT "TenantMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventMember" ADD CONSTRAINT "EventMember_eventId_tenantId_fkey" FOREIGN KEY ("eventId", "tenantId") REFERENCES "Event"("id", "tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventMember" ADD CONSTRAINT "EventMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contributor" ADD CONSTRAINT "Contributor_eventId_tenantId_fkey" FOREIGN KEY ("eventId", "tenantId") REFERENCES "Event"("id", "tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contributor" ADD CONSTRAINT "Contributor_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "EventMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pledge" ADD CONSTRAINT "Pledge_contributorId_eventId_tenantId_fkey" FOREIGN KEY ("contributorId", "eventId", "tenantId") REFERENCES "Contributor"("id", "eventId", "tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_contributorId_eventId_tenantId_fkey" FOREIGN KEY ("contributorId", "eventId", "tenantId") REFERENCES "Contributor"("id", "eventId", "tenantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_receivedById_fkey" FOREIGN KEY ("receivedById") REFERENCES "EventMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Checks Prisma's schema language cannot express. Prisma leaves CHECK
-- constraints alone when diffing, so later migrations keep them.

-- Money is whole units of the event's currency.
ALTER TABLE "Pledge"  ADD CONSTRAINT "Pledge_amount_positive"  CHECK ("amount" > 0);
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_receiptNo_positive" CHECK ("receiptNo" > 0);
ALTER TABLE "Event"   ADD CONSTRAINT "Event_target_not_negative" CHECK ("target" >= 0);
ALTER TABLE "Event"   ADD CONSTRAINT "Event_currency_code" CHECK ("currency" ~ '^[A-Z]{3}$');

-- Phone numbers are stored in E.164 form (+255754210118) so invites match accounts.
ALTER TABLE "User"        ADD CONSTRAINT "User_phoneNumber_e164"        CHECK ("phoneNumber" ~ '^\+[1-9][0-9]{7,14}$');
ALTER TABLE "EventMember" ADD CONSTRAINT "EventMember_phoneNumber_e164" CHECK ("phoneNumber" IS NULL OR "phoneNumber" ~ '^\+[1-9][0-9]{7,14}$');
ALTER TABLE "Contributor" ADD CONSTRAINT "Contributor_phoneNumber_e164" CHECK ("phoneNumber" IS NULL OR "phoneNumber" ~ '^\+[1-9][0-9]{7,14}$');

-- A contributor's side only makes sense for weddings, so it stays optional.
