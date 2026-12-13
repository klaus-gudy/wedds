// Fills Postgres with a demo account and a sample wedding so the screens have
// something to show. Run with `npm run db:seed`; running it again changes
// nothing once the demo account exists.
//
// Demo sign-in: phone 0712 400 100, password below. Local development only.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import type { CardType, EventRole, PaymentMethod, Side } from "../generated/prisma/enums";
import { hashPassword } from "../lib/password";
import { normalizePhone } from "../lib/phone";

const DEMO_PHONE = "+255712400100";
const DEMO_PASSWORD = "karibu-wedds-demo";

type Pay = [amount: number, method: PaymentMethod, daysAgo: number, reference?: string];
type Row = [
  name: string,
  phone: string,
  side: Side,
  relation: string,
  owner: number,
  card: CardType,
  pledge: number,
  payments: Pay[],
];

// The first member is the demo account itself.
const COMMITTEE: [name: string, phone: string, role: EventRole][] = [
  ["Neema Lyimo", "0712 400 100", "OWNER"],
  ["Baraka Mollel", "0754 400 200", "ADMIN"],
  ["Asha Mrema", "0765 400 300", "TREASURER"],
  ["Joseph Kimaro", "0688 400 400", "MEMBER"],
];
const TREASURER = 2;

// owner is an index into COMMITTEE.
const CONTRIBUTORS: Row[] = [
  ["Juma Mwakyusa", "0754 210 118", "GROOM", "Uncle", 2, "DOUBLE", 500000, [[200000, "MPESA", 0, "QK7H2L9XP"]]],
  ["Rehema Kisanga", "0713 552 904", "BRIDE", "Aunt", 0, "DOUBLE", 300000, [[300000, "BANK", 1, "CRDB 88213"]]],
  ["Daudi Mollel", "0688 901 337", "GROOM", "Colleague", 1, "VIP", 1000000, []],
  ["Fatma Said", "0777 431 260", "BRIDE", "Friend", 0, "SINGLE", 200000, [[100000, "AIRTEL", 2]]],
  ["Peter Massawe", "0765 118 042", "GROOM", "Friend", 1, "SINGLE", 150000, [[150000, "MPESA", 9, "QJ2D8KX1A"]]],
  ["Grace Mushi", "0715 640 773", "BRIDE", "Church", 0, "DOUBLE", 400000, []],
  ["Hamisi Bakari", "0744 302 615", "GROOM", "Neighbour", 2, "SINGLE", 100000, [[100000, "CASH", 1]]],
  ["Lucy Shayo", "0682 774 190", "BRIDE", "Friend", 0, "DOUBLE", 250000, [[50000, "MPESA", 16, "QH9P3ML2Z"]]],
  ["Emmanuel Lyimo", "0756 883 421", "GROOM", "Cousin", 2, "DOUBLE", 600000, []],
  ["Zawadi Ngowi", "0719 205 586", "BRIDE", "Friend", 0, "SINGLE", 100000, [[100000, "MPESA", 1, "QK6F1T3MA"]]],
  ["Halima Juma", "0717 330 912", "BRIDE", "Aunt", 0, "VIP", 800000, [[400000, "BANK", 30, "NMB 11902"], [200000, "MPESA", 12, "QJ8R2LP0C"]]],
  ["Samwel Urio", "0757 119 448", "GROOM", "Colleague", 1, "SINGLE", 100000, [[100000, "MIXX", 23]]],
  ["Mwanaidi Hassan", "0776 908 115", "BRIDE", "Neighbour", 3, "SINGLE", 50000, [[50000, "CASH", 37]]],
  ["Godfrey Swai", "0762 551 780", "GROOM", "Uncle", 2, "VIP", 1000000, [[500000, "BANK", 44, "CRDB 77120"], [500000, "BANK", 5, "CRDB 90314"]]],
  ["Agnes Temba", "0714 662 305", "BRIDE", "Church", 3, "DOUBLE", 300000, [[150000, "MPESA", 19, "QI1K7UB4D"]]],
  ["Hassan Mbwana", "0689 400 731", "GROOM", "Friend", 2, "DOUBLE", 250000, [[100000, "AIRTEL", 26]]],
  ["Esther Minja", "0718 227 664", "BRIDE", "Cousin", 0, "DOUBLE", 400000, [[400000, "MPESA", 33, "QG4N6WE8F"]]],
  ["Ibrahim Salim", "0773 815 290", "GROOM", "Colleague", 1, "SINGLE", 150000, []],
  ["Rose Kweka", "0716 093 548", "BRIDE", "Aunt", 3, "DOUBLE", 500000, [[250000, "MIXX", 40], [250000, "MPESA", 8, "QJ5V9HC3G"]]],
  ["Kelvin Mushi", "0655 380 127", "GROOM", "Friend", 1, "SINGLE", 100000, [[50000, "MPESA", 3, "QK2Z7RD6H"]]],
  ["Saida Omari", "0778 642 019", "BRIDE", "Neighbour", 3, "SINGLE", 100000, []],
  ["Michael Tarimo", "0763 290 856", "GROOM", "Cousin", 2, "DOUBLE", 300000, [[300000, "BANK", 51, "NMB 10478"]]],
];

function daysFromToday(days: number): Date {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

function phone(local: string): string {
  const e164 = normalizePhone(local);
  if (!e164) throw new Error(`Bad sample phone number: ${local}`);
  return e164;
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set. Copy .env.example to .env first.");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

  try {
    if (await prisma.user.findUnique({ where: { phoneNumber: DEMO_PHONE } })) {
      console.log("Demo account already exists; nothing to do.");
      return;
    }
    const passwordHash = await hashPassword(DEMO_PASSWORD);

    await prisma.$transaction(
      async (tx) => {
        const user = await tx.user.create({
          data: { name: COMMITTEE[0][0], phoneNumber: DEMO_PHONE, passwordHash },
        });
        const tenant = await tx.tenant.create({
          data: {
            name: "Neema’s events",
            slug: "neema-demo",
            members: { create: { userId: user.id, role: "OWNER" } },
          },
        });
        const event = await tx.event.create({
          data: {
            tenantId: tenant.id,
            type: "WEDDING",
            name: "Neema & Baraka",
            eventDate: daysFromToday(62),
            venue: "Arusha",
            target: 12_000_000,
            paymentInstructions: "M-Pesa 0765 400 300 (Asha Mrema)",
          },
        });

        const members = [];
        for (const [i, [name, number, role]] of COMMITTEE.entries()) {
          members.push(
            await tx.eventMember.create({
              data: {
                tenantId: tenant.id,
                eventId: event.id,
                userId: i === 0 ? user.id : null,
                name,
                phoneNumber: phone(number),
                role,
                joinedAt: i === 0 ? new Date() : null,
              },
            }),
          );
        }

        // Receipts are numbered in the order the money came in.
        const payments: { contributorId: string; pay: Pay }[] = [];
        for (const [name, number, side, relation, owner, card, pledge, pays] of CONTRIBUTORS) {
          const paid = pays.reduce((sum, p) => sum + p[0], 0);
          const issued = paid >= pledge && pays.some((p) => p[2] > 7);
          const contributor = await tx.contributor.create({
            data: {
              tenantId: tenant.id,
              eventId: event.id,
              name,
              phoneNumber: phone(number),
              side,
              relation,
              ownerId: members[owner]!.id,
              cardType: card,
              cardIssuedAt: issued ? daysFromToday(-7) : null,
              pledges: { create: { amount: pledge, createdAt: daysFromToday(-56) } },
            },
          });
          for (const pay of pays) payments.push({ contributorId: contributor.id, pay });
        }

        payments.sort((a, b) => b.pay[2] - a.pay[2]);
        for (const [index, { contributorId, pay }] of payments.entries()) {
          const [amount, method, daysAgo, reference = ""] = pay;
          await tx.payment.create({
            data: {
              tenantId: tenant.id,
              eventId: event.id,
              contributorId,
              receiptNo: index + 1,
              amount,
              method,
              reference,
              receivedById: members[TREASURER]!.id,
              paidOn: daysFromToday(-daysAgo),
            },
          });
        }
        await tx.event.update({ where: { id: event.id }, data: { nextReceiptNo: payments.length + 1 } });
      },
      { timeout: 30_000 },
    );

    console.log(`Seeded the demo wedding. Sign in with 0712 400 100 and the demo password.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
