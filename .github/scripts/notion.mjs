// Agrega una línea por commit publicado en master a la página de Notion.
const { NOTION_TOKEN, NOTION_PAGE_ID, COMMITS, REPO_URL } = process.env;

if (!NOTION_TOKEN) {
  console.log("Falta el secreto NOTION_TOKEN. No se actualiza Notion.");
  process.exit(0);
}

const fecha = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());
const commits = JSON.parse(COMMITS || "[]");
const texto = (content, link) => ({ type: "text", text: { content, link: link ? { url: link } : null } });

const bloques = commits.map((c) => {
  const titulo = c.message.split("\n")[0].slice(0, 1800);
  const sha = c.id.slice(0, 7);
  return {
    object: "block",
    type: "bulleted_list_item",
    bulleted_list_item: {
      rich_text: [texto(`${fecha} · ${titulo} · `), texto(sha, `${REPO_URL}/commit/${c.id}`)],
    },
  };
});

if (bloques.length === 0) {
  console.log("No hay commits nuevos.");
  process.exit(0);
}

const res = await fetch(`https://api.notion.com/v1/blocks/${NOTION_PAGE_ID}/children`, {
  method: "PATCH",
  headers: {
    Authorization: `Bearer ${NOTION_TOKEN}`,
    "Notion-Version": "2022-06-28",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ children: bloques.slice(0, 100) }),
});

if (!res.ok) {
  console.error(`Notion respondió ${res.status}: ${await res.text()}`);
  process.exit(1);
}
console.log(`Notion actualizado con ${bloques.length} publicación(es).`);
