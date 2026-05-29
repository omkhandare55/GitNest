import { useRef, useCallback } from 'react';
import Editor, { loader } from '@monaco-editor/react';

loader.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs' } });

const LANGUAGE_SNIPPETS = {
  javascript: [
    { label: 'console.log', insertText: 'console.log(${1:value});', documentation: 'Log to console' },
    { label: 'function', insertText: 'function ${1:name}(${2:params}) {\n\t$0\n}', documentation: 'Function declaration' },
    { label: 'arrow function', insertText: 'const ${1:name} = (${2:params}) => {\n\t$0\n};', documentation: 'Arrow function' },
    { label: 'for loop', insertText: 'for (let ${1:i} = 0; ${1:i} < ${2:length}; ${1:i}++) {\n\t$0\n}', documentation: 'For loop' },
    { label: 'import', insertText: 'import ${1:name} from "${2:module}";', documentation: 'Import statement' },
    { label: 'export default', insertText: 'export default ${1:name};', documentation: 'Export default' },
  ],
  typescript: [
    { label: 'interface', insertText: 'interface ${1:Name} {\n\t${2:key}: ${3:string};\n}', documentation: 'Interface declaration' },
    { label: 'type', insertText: 'type ${1:Name} = ${2:string};', documentation: 'Type alias' },
    { label: 'arrow function', insertText: 'const ${1:name} = (${2:params}): ${3:void} => {\n\t$0\n};', documentation: 'Typed arrow function' },
  ],
  python: [
    { label: 'def', insertText: 'def ${1:name}(${2:args}):\n\t${0:pass}', documentation: 'Function definition' },
    { label: 'class', insertText: 'class ${1:Name}:\n\tdef __init__(self${2:, args}):\n\t\t${0:pass}', documentation: 'Class definition' },
    { label: 'if main', insertText: 'if __name__ == "__main__":\n\t${0:pass}', documentation: 'Main guard' },
  ],
  java: [
    { label: 'public class', insertText: 'public class ${1:Name} {\n\t${0:}\n}', documentation: 'Class declaration' },
    { label: 'public static void main', insertText: 'public static void main(String[] args) {\n\t${0:}\n}', documentation: 'Main method' },
  ],
  html: [
    { label: 'html5 template', insertText: '<!DOCTYPE html>\n<html lang="en">\n<head>\n\t<meta charset="UTF-8">\n\t<meta name="viewport" content="width=device-width, initial-scale=1.0">\n\t<title>${1:Document}</title>\n</head>\n<body>\n\t$0\n</body>\n</html>', documentation: 'HTML5 boilerplate' },
    { label: 'div', insertText: '<div${1: class="${2:name}"}>$0</div>', documentation: 'Div element' },
  ],
  css: [
    { label: 'flexbox center', insertText: 'display: flex;\nalign-items: center;\njustify-content: center;', documentation: 'Center with flexbox' },
    { label: 'media query', insertText: '@media (max-width: ${1:768px}) {\n\t$0\n}', documentation: 'Media query' },
  ],
  json: [
    { label: 'property', insertText: '"${1:key}": ${2:value}', documentation: 'JSON property' },
  ],
};

const LANGUAGES = [
  'javascript', 'typescript', 'python', 'java', 'cpp', 'csharp',
  'go', 'rust', 'html', 'css', 'json', 'xml', 'yaml',
  'markdown', 'sql', 'bash', 'php', 'ruby', 'swift',
];

function completionsFromSnippets(snippets, range) {
  return snippets.map((s) => ({
    label: s.label,
    kind: window.monaco?.languages.CompletionItemKind.Snippet,
    insertText: s.insertText,
    insertTextRules: window.monaco?.languages.CompletionItemInsertTextRule.InsertAsSnippet,
    documentation: s.documentation,
    range,
  }));
}

function setupCompletionProvider(monaco, language) {
  const snippets = LANGUAGE_SNIPPETS[language] || LANGUAGE_SNIPPETS.javascript;

  const dispose = monaco.languages.registerCompletionItemProvider(language, {
    triggerCharacters: ['.', '/', ' ', '('],
    provideCompletionItems(model, position) {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      };
      const suggestions = completionsFromSnippets(snippets, range);
      return { suggestions };
    },
  });

  return dispose;
}

export default function CodeEditor({
  value = '',
  onChange = () => {},
  language = 'javascript',
  height = '400px',
  theme = 'vs-dark',
  readOnly = false,
}) {
  const editorRef = useRef(null);
  const disposablesRef = useRef([]);

  const handleEditorDidMount = useCallback((editor, monaco) => {
    editorRef.current = editor;

    for (const lang of LANGUAGES) {
      const d = setupCompletionProvider(monaco, lang);
      disposablesRef.current.push(d);
    }

    for (const [label, keywords] of Object.entries({
      javascript: ['require', 'import', 'export', 'const', 'let', 'var', 'function', 'class', 'async', 'await'],
      python: ['def', 'class', 'import', 'from', 'as', 'if', 'elif', 'else', 'for', 'while', 'return', 'yield'],
    })) {
      disposablesRef.current.push(
        monaco.languages.registerCompletionItemProvider(label, {
          provideCompletionItems(model, position) {
            const word = model.getWordUntilPosition(position);
            const range = {
              startLineNumber: position.lineNumber,
              endLineNumber: position.lineNumber,
              startColumn: word.startColumn,
              endColumn: word.endColumn,
            };
            return {
              suggestions: keywords.map((kw) => ({
                label: kw,
                kind: monaco.languages.CompletionItemKind.Keyword,
                insertText: kw,
                range,
              })),
            };
          },
        }),
      );
    }
  }, []);

  const handleChange = useCallback((newValue) => {
    onChange(newValue);
  }, [onChange]);

  return (
    <div className="overflow-hidden rounded-xl border border-white/10">
      <Editor
        height={height}
        language={language}
        value={value}
        onChange={handleChange}
        theme={theme}
        onMount={handleEditorDidMount}
        loading={<div className="flex items-center justify-center bg-slate-950 text-zinc-400 p-8">Loading editor...</div>}
        options={{
          readOnly,
          minimap: { enabled: true },
          fontSize: 14,
          lineNumbers: 'on',
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          wordWrap: 'on',
          smoothScrolling: true,
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          bracketPairColorization: { enabled: true },
          autoClosingBrackets: 'always',
          autoClosingQuotes: 'always',
          formatOnPaste: true,
          formatOnType: true,
          suggestOnTriggerCharacters: true,
          quickSuggestions: { other: true, comments: true, strings: true },
          snippetSuggestions: 'top',
          tabCompletion: 'on',
          suggest: {
            showKeywords: true,
            showSnippets: true,
            showMethods: true,
            showFunctions: true,
            showClasses: true,
          },
        }}
      />
    </div>
  );
}

export { LANGUAGES, LANGUAGE_SNIPPETS };
