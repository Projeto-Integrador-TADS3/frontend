/** Linhas de um aviso: uma só vira texto corrido; várias viram lista, com "+N" para as que não couberam. */
const IssueLines = ({ lines, hidden }: { lines: string[]; hidden: number }) => {
  if (lines.length === 1 && hidden === 0) return <span>{lines[0]}</span>;
  return (
    <ul className="list-disc space-y-0.5 pl-4">
      {lines.map((line, index) => (
        <li key={`${index}-${line}`}>{line}</li>
      ))}
      {hidden > 0 && <li className="list-none font-medium">+{hidden}</li>}
    </ul>
  );
};

export default IssueLines;
