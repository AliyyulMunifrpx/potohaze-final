// Taruh sebagai components/help/help-blocks-view.jsx
// Merender `blocks` halaman bantuan (format: block-format.md). Dipakai pratinjau di editor admin dan
// bisa dipakai modal bantuan di sisi user. Teks polos: tidak ada HTML / markdown, jadi aman.
// Komponen server biasa (tanpa hook).
//
//   <HelpBlocksView blocks={page.blocks} />
//
// Blok `image` dengan `url` null (gambar sudah hilang) dilewati.

const TONE = {
  info: { label: "Info", box: "bg-secondary/5 border-secondary/20" },
  tip: { label: "Tips", box: "bg-accent/10 border-accent/40" },
  warning: {
    label: "Perhatian",
    box: "bg-destructive/10 border-destructive/40",
  },
};

function Block({ block }) {
  switch (block.type) {
    case "heading":
      return block.level === 3 ? (
        <h3 className="pt-2 text-base font-semibold text-secondary">
          {block.text}
        </h3>
      ) : (
        <h2 className="pt-3 text-xl font-semibold text-secondary">
          {block.text}
        </h2>
      );

    case "paragraph":
      // pre-line: "\n" di teks menjadi baris baru
      return (
        <p className="whitespace-pre-line text-secondary/90">{block.text}</p>
      );

    case "list": {
      const List = block.ordered ? "ol" : "ul";
      return (
        <List
          className={`${block.ordered ? "list-decimal" : "list-disc"} flex flex-col gap-1 pl-6 text-secondary/90`}
        >
          {block.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </List>
      );
    }

    case "callout": {
      const tone = TONE[block.tone] ?? TONE.info;
      return (
        <div
          className={`flex flex-col gap-1 rounded-xl border p-3 ${tone.box}`}
        >
          <p className="text-sm font-semibold text-secondary">{tone.label}</p>
          <p className="whitespace-pre-line text-secondary/90">{block.text}</p>
        </div>
      );
    }

    case "image":
      if (!block.url) return null;
      return (
        <figure className="flex flex-col gap-1">
          <img
            src={block.url}
            alt={block.alt ?? block.caption ?? ""}
            loading="lazy"
            className="w-full rounded-xl border border-secondary/15"
          />
          {block.caption && (
            <figcaption className="text-sm text-secondary/60">
              {block.caption}
            </figcaption>
          )}
        </figure>
      );

    default:
      return null; // tipe baru yang belum dikenal FE: dilewati
  }
}

export default function HelpBlocksView({ blocks = [], className = "" }) {
  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      {blocks.map((block, i) => (
        <Block key={i} block={block} />
      ))}
    </div>
  );
}
