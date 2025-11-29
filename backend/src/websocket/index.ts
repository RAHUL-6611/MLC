import { WebSocketServer, WebSocket } from 'ws';
import { executeCode } from '../services/executor';
import { z } from 'zod';

interface WebSocketMessage {
  type: string;
  data: any;
}

const executeSchema = z.object({
  language: z.enum(['python', 'javascript', 'java', 'cpp', 'c']),
  code: z.string().min(1).max(100000),
  input: z.string().optional(),
});

export function setupWebSocket(wss: WebSocketServer) {
  wss.on('connection', (ws: WebSocket) => {
    console.log('WebSocket client connected');

    ws.on('message', async (message: string) => {
      try {
        const parsed: WebSocketMessage = JSON.parse(message);

        if (parsed.type === 'execute') {
          const { language, code, input } = executeSchema.parse(parsed.data);

          // Send start message
          ws.send(JSON.stringify({
            type: 'start',
            data: { language },
          }));

          // Execute in chunks for streaming
          try {
            const result = await executeCode(language, code, input || '');
            
            // Send output chunks
            if (result.output) {
              const chunks = result.output.split('\n');
              for (const chunk of chunks) {
                ws.send(JSON.stringify({
                  type: 'output',
                  data: chunk + '\n',
                }));
              }
            }

            // Send error if any
            if (result.error) {
              ws.send(JSON.stringify({
                type: 'error',
                data: result.error,
              }));
            }

            // Send completion
            ws.send(JSON.stringify({
              type: 'complete',
              data: {
                exitCode: result.exitCode,
              },
            }));
          } catch (error: any) {
            ws.send(JSON.stringify({
              type: 'error',
              data: error.message || 'Execution failed',
            }));
          }
        }
      } catch (error) {
        ws.send(JSON.stringify({
          type: 'error',
          data: error instanceof Error ? error.message : 'Invalid request',
        }));
      }
    });

    ws.on('close', () => {
      console.log('WebSocket client disconnected');
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  });
}


