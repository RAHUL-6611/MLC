import { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { useAuthStore } from '../store/authStore';
import { executeCode, ExecuteRequest } from '../api/client';
import './CompilerPlayground.css';

const LANGUAGES = [
  { value: 'python', label: 'Python', defaultCode: 'print("Hello, World!")' },
  { value: 'javascript', label: 'JavaScript', defaultCode: 'console.log("Hello, World!");' },
  { value: 'java', label: 'Java', defaultCode: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, World!");\n    }\n}' },
  { value: 'cpp', label: 'C++', defaultCode: '#include <iostream>\n\nint main() {\n    std::cout << "Hello, World!" << std::endl;\n    return 0;\n}' },
  { value: 'c', label: 'C', defaultCode: '#include <stdio.h>\n\nint main() {\n    printf("Hello, World!\\n");\n    return 0;\n}' },
] as const;

export function CompilerPlayground() {
  const [language, setLanguage] = useState<ExecuteRequest['language']>('python');
  const [code, setCode] = useState(LANGUAGES[0].defaultCode);
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionTime, setExecutionTime] = useState<number | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const { user, clearAuth } = useAuthStore();

  useEffect(() => {
    // Update code when language changes
    const langConfig = LANGUAGES.find(l => l.value === language);
    if (langConfig) {
      setCode(langConfig.defaultCode);
    }
  }, [language]);

  const handleExecute = async () => {
    setIsExecuting(true);
    setOutput('');
    setError('');
    setExecutionTime(null);

    try {
      const result = await executeCode({
        language,
        code,
        input: input || undefined,
      });

      setOutput(result.output);
      setError(result.error);
      setExecutionTime(result.executionTime);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Execution failed');
    } finally {
      setIsExecuting(false);
    }
  };

  const handleLanguageChange = (newLanguage: ExecuteRequest['language']) => {
    setLanguage(newLanguage);
  };

  const handleLogout = () => {
    clearAuth();
    window.location.href = '/login';
  };

  return (
    <div className="playground-container">
      <div className="playground-header">
        <div className="header-left">
          <h1>MLC Playground</h1>
          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value as ExecuteRequest['language'])}
            className="language-select"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.value} value={lang.value}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>
        <div className="header-right">
          <span className="username">{user?.username}</span>
          <button onClick={handleLogout} className="logout-btn">
            Logout
          </button>
        </div>
      </div>

      <div className="playground-content">
        <div className="editor-panel">
          <div className="panel-header">
            <span>Code Editor</span>
            <button
              onClick={handleExecute}
              disabled={isExecuting}
              className="run-btn"
            >
              {isExecuting ? 'Running...' : '▶ Run'}
            </button>
          </div>
          <Editor
            height="100%"
            language={language}
            value={code}
            onChange={(value) => setCode(value || '')}
            theme="vs-dark"
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              wordWrap: 'on',
              automaticLayout: true,
            }}
          />
        </div>

        <div className="output-panel">
          <div className="panel-header">
            <span>Output</span>
            {executionTime !== null && (
              <span className="execution-time">{executionTime}ms</span>
            )}
          </div>
          <div className="input-section">
            <label>Input (stdin):</label>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter input here..."
              className="input-textarea"
            />
          </div>
          <div className="output-section">
            {error && (
              <div className="error-output">
                <strong>Error:</strong>
                <pre>{error}</pre>
              </div>
            )}
            {output && (
              <div className="stdout-output">
                <strong>Output:</strong>
                <pre>{output}</pre>
              </div>
            )}
            {!output && !error && !isExecuting && (
              <div className="empty-output">No output yet. Click "Run" to execute your code.</div>
            )}
            {isExecuting && (
              <div className="executing-output">Executing...</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}


