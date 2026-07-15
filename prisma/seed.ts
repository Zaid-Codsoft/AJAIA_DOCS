import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Deterministic seeded users so reviewers can log in and test the sharing flow.
const USERS = [
  { id: "user_alice", email: "alice@ajaia.test", name: "Alice Owner" },
  { id: "user_bob", email: "bob@ajaia.test", name: "Bob Editor" },
  { id: "user_carol", email: "carol@ajaia.test", name: "Carol Viewer" },
];

async function main() {
  for (const u of USERS) {
    await prisma.user.upsert({
      where: { id: u.id },
      update: { email: u.email, name: u.name },
      create: u,
    });
  }

  // A sample document owned by Alice, shared with Bob (EDIT) and Carol (VIEW).
  const welcome = await prisma.document.upsert({
    where: { id: "doc_welcome" },
    update: {},
    create: {
      id: "doc_welcome",
      title: "Welcome to Ajaia Docs",
      ownerId: "user_alice",
      content: `
        <h1>Welcome to Ajaia Docs</h1>
        <p>This is a <strong>collaborative</strong> document editor. Try the toolbar to make text
        <strong>bold</strong>, <em>italic</em>, or <u>underlined</u>.</p>
        <h2>Things you can do</h2>
        <ul>
          <li>Create and rename documents</li>
          <li>Format with headings, lists, and inline styles</li>
          <li>Import .txt, .md, and .docx files</li>
          <li>Share documents with view or edit access</li>
        </ul>
        <ol>
          <li>Edit — changes autosave</li>
          <li>Share — invite a teammate</li>
          <li>Reopen — everything persists</li>
        </ol>
      `.trim(),
    },
  });

  await prisma.share.upsert({
    where: { documentId_userId: { documentId: welcome.id, userId: "user_bob" } },
    update: { permission: "EDIT" },
    create: { documentId: welcome.id, userId: "user_bob", permission: "EDIT" },
  });

  await prisma.share.upsert({
    where: {
      documentId_userId: { documentId: welcome.id, userId: "user_carol" },
    },
    update: { permission: "VIEW" },
    create: { documentId: welcome.id, userId: "user_carol", permission: "VIEW" },
  });

  // A second document owned by Bob (so Alice's dashboard isn't the only populated one).
  await prisma.document.upsert({
    where: { id: "doc_bob_notes" },
    update: {},
    create: {
      id: "doc_bob_notes",
      title: "Bob's Project Notes",
      ownerId: "user_bob",
      content:
        "<h2>Project Notes</h2><p>Private notes owned by Bob. Not shared with anyone yet.</p>",
    },
  });

  console.log("Seed complete:");
  console.log("  Users:", USERS.map((u) => u.email).join(", "));
  console.log("  Documents: 'Welcome to Ajaia Docs' (Alice), 'Bob's Project Notes' (Bob)");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
