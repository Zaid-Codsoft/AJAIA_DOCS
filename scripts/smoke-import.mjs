// Ad-hoc smoke test for the multipart import endpoint (Node 18+ global fetch/FormData/Blob).
const base = "http://localhost:3000";

const usersRes = await fetch(`${base}/api/users`);
const { users } = await usersRes.json();
const alice = users.find((u) => u.email === "alice@ajaia.test");

const loginRes = await fetch(`${base}/api/auth/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ userId: alice.id }),
});
const cookie = loginRes.headers.get("set-cookie").split(";")[0];

// Import a markdown file.
const md = "# Imported Heading\n\n- one\n- two\n\n**bold** and *italic*";
const fd = new FormData();
fd.append("file", new Blob([md], { type: "text/markdown" }), "sample-import.md");
const impRes = await fetch(`${base}/api/documents/import`, {
  method: "POST",
  headers: { cookie },
  body: fd,
});
const imp = await impRes.json();
console.log("import status:", impRes.status, "->", JSON.stringify(imp));

const docRes = await fetch(`${base}/api/documents/${imp.document.id}`, {
  headers: { cookie },
});
const doc = await docRes.json();
console.log("content:", doc.document.content.replace(/\s+/g, " ").trim());

// Reject an unsupported type.
const bad = new FormData();
bad.append("file", new Blob(["x"], { type: "application/octet-stream" }), "bad.exe");
const badRes = await fetch(`${base}/api/documents/import`, {
  method: "POST",
  headers: { cookie },
  body: bad,
});
console.log("unsupported status (expect 400):", badRes.status);
