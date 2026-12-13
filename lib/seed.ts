import type { DatabaseSync } from "node:sqlite";

type Pay = [amount: number, method: string, daysAgo: number, reference?: string];
type Row = [
  name: string,
  phone: string,
  side: "bride" | "groom",
  relation: string,
  ownerId: number,
  card: "single" | "double" | "vip",
  pledge: number,
  payments: Pay[],
];

const COMMITTEE: [string, string, string][] = [
  ["Neema Lyimo", "0712 400 100", "admin"],
  ["Baraka Mollel", "0754 400 200", "admin"],
  ["Asha Mrema", "0765 400 300", "treasurer"],
  ["Joseph Kimaro", "0688 400 400", "member"],
];

// Sample contributors so the app has something to show on first run.
const CONTRIBUTORS: Row[] = [
  ["Juma Mwakyusa", "0754 210 118", "groom", "Uncle", 3, "double", 500000, [[200000, "mpesa", 0, "QK7H2L9XP"]]],
  ["Rehema Kisanga", "0713 552 904", "bride", "Aunt", 1, "double", 300000, [[300000, "bank", 1, "CRDB 88213"]]],
  ["Daudi Mollel", "0688 901 337", "groom", "Colleague", 2, "vip", 1000000, []],
  ["Fatma Said", "0777 431 260", "bride", "Friend", 1, "single", 200000, [[100000, "airtel", 2]]],
  ["Peter Massawe", "0765 118 042", "groom", "Friend", 2, "single", 150000, [[150000, "mpesa", 9, "QJ2D8KX1A"]]],
  ["Grace Mushi", "0715 640 773", "bride", "Church", 1, "double", 400000, []],
  ["Hamisi Bakari", "0744 302 615", "groom", "Neighbour", 3, "single", 100000, [[100000, "cash", 1]]],
  ["Lucy Shayo", "0682 774 190", "bride", "Friend", 1, "double", 250000, [[50000, "mpesa", 16, "QH9P3ML2Z"]]],
  ["Emmanuel Lyimo", "0756 883 421", "groom", "Cousin", 3, "double", 600000, []],
  ["Zawadi Ngowi", "0719 205 586", "bride", "Friend", 1, "single", 100000, [[100000, "mpesa", 1, "QK6F1T3MA"]]],
  ["Halima Juma", "0717 330 912", "bride", "Aunt", 1, "vip", 800000, [[400000, "bank", 30, "NMB 11902"], [200000, "mpesa", 12, "QJ8R2LP0C"]]],
  ["Samwel Urio", "0757 119 448", "groom", "Colleague", 2, "single", 100000, [[100000, "mixx", 23]]],
  ["Mwanaidi Hassan", "0776 908 115", "bride", "Neighbour", 4, "single", 50000, [[50000, "cash", 37]]],
  ["Godfrey Swai", "0762 551 780", "groom", "Uncle", 3, "vip", 1000000, [[500000, "bank", 44, "CRDB 77120"], [500000, "bank", 5, "CRDB 90314"]]],
  ["Agnes Temba", "0714 662 305", "bride", "Church", 4, "double", 300000, [[150000, "mpesa", 19, "QI1K7UB4D"]]],
  ["Hassan Mbwana", "0689 400 731", "groom", "Friend", 3, "double", 250000, [[100000, "airtel", 26]]],
  ["Esther Minja", "0718 227 664", "bride", "Cousin", 1, "double", 400000, [[400000, "mpesa", 33, "QG4N6WE8F"]]],
  ["Ibrahim Salim", "0773 815 290", "groom", "Colleague", 2, "single", 150000, []],
  ["Rose Kweka", "0716 093 548", "bride", "Aunt", 4, "double", 500000, [[250000, "mixx", 40], [250000, "mpesa", 8, "QJ5V9HC3G"]]],
  ["Kelvin Mushi", "0655 380 127", "groom", "Friend", 2, "single", 100000, [[50000, "mpesa", 3, "QK2Z7RD6H"]]],
  ["Saida Omari", "0778 642 019", "bride", "Neighbour", 4, "single", 100000, []],
  ["Michael Tarimo", "0763 290 856", "groom", "Cousin", 3, "double", 300000, [[300000, "bank", 51, "NMB 10478"]]],
];

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function isoDaysAhead(days: number): string {
  return isoDaysAgo(-days);
}

export function seedSampleData(database: DatabaseSync) {
  database.exec("BEGIN");
  try {
    database
      .prepare(
        "INSERT INTO wedding (id, couple, wedding_date, venue, target, payment_instructions) VALUES (1, ?, ?, ?, ?, ?)",
      )
      .run(
        "Neema & Baraka",
        isoDaysAhead(62),
        "Arusha",
        12000000,
        "M-Pesa 0765 400 300 (Asha Mrema)",
      );

    const addMember = database.prepare(
      "INSERT INTO committee_members (name, phone, role) VALUES (?, ?, ?)",
    );
    for (const m of COMMITTEE) addMember.run(...m);

    const addContributor = database.prepare(
      "INSERT INTO contributors (name, phone, side, relation, owner_id, card_type, card_issued) VALUES (?, ?, ?, ?, ?, ?, ?)",
    );
    const addPledge = database.prepare(
      "INSERT INTO pledges (contributor_id, amount, created_at) VALUES (?, ?, ?)",
    );
    const addPayment = database.prepare(
      "INSERT INTO payments (contributor_id, amount, method, reference, received_by, paid_on) VALUES (?, ?, ?, ?, ?, ?)",
    );

    for (const [name, phone, side, relation, owner, card, pledge, pays] of CONTRIBUTORS) {
      const paid = pays.reduce((sum, p) => sum + p[0], 0);
      const issued = paid >= pledge && pays.some((p) => p[2] > 7) ? 1 : 0;
      const { lastInsertRowid } = addContributor.run(name, phone, side, relation, owner, card, issued);
      addPledge.run(lastInsertRowid, pledge, isoDaysAgo(56));
      for (const [amount, method, daysAgo, ref = ""] of pays) {
        addPayment.run(lastInsertRowid, amount, method, ref, 3, isoDaysAgo(daysAgo));
      }
    }
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

/** A blank wedding row for people who start without sample data. */
export function seedEmptyWedding(database: DatabaseSync) {
  database
    .prepare(
      "INSERT OR IGNORE INTO wedding (id, couple, wedding_date, venue, target) VALUES (1, ?, ?, '', 0)",
    )
    .run("Our wedding", isoDaysAhead(90));
  database
    .prepare("INSERT INTO committee_members (name, role) SELECT 'Treasurer', 'treasurer' WHERE NOT EXISTS (SELECT 1 FROM committee_members)")
    .run();
}
