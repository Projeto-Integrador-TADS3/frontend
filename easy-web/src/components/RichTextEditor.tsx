import { useEffect, useRef } from "react";
import { Bold, Heading1, Heading2, Italic, List, ListOrdered, Pilcrow, Quote } from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const tools = [
  { label: "Paragrafo", icon: Pilcrow, command: "formatBlock", value: "p" },
  { label: "Titulo 1", icon: Heading1, command: "formatBlock", value: "h1" },
  { label: "Titulo 2", icon: Heading2, command: "formatBlock", value: "h2" },
  { label: "Negrito", icon: Bold, command: "bold" },
  { label: "Italico", icon: Italic, command: "italic" },
  { label: "Lista", icon: List, command: "insertUnorderedList" },
  { label: "Lista numerada", icon: ListOrdered, command: "insertOrderedList" },
  { label: "Citacao", icon: Quote, command: "formatBlock", value: "blockquote" },
];

const RichTextEditor = ({ value, onChange, placeholder }: RichTextEditorProps) => {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value;
    }
  }, [value]);

  const runCommand = (command: string, commandValue?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    onChange(editorRef.current?.innerHTML ?? "");
  };

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-background focus-within:border-foreground">
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-card px-2 py-2">
        {tools.map((tool) => (
          <button
            key={`${tool.command}-${tool.value ?? ""}`}
            type="button"
            onClick={() => runCommand(tool.command, tool.value)}
            className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            title={tool.label}
            aria-label={tool.label}
          >
            <tool.icon className="h-4 w-4" />
          </button>
        ))}
      </div>
      <div
        ref={editorRef}
        contentEditable
        role="textbox"
        aria-multiline="true"
        data-placeholder={placeholder}
        onInput={(event) => onChange(event.currentTarget.innerHTML)}
        className="rich-text-editor min-h-40 px-4 py-3 text-sm outline-none"
        suppressContentEditableWarning
      />
    </div>
  );
};

export default RichTextEditor;
