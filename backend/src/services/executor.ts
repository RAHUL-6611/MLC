import Docker from 'dockerode';
import { pack } from 'tar-stream';

const docker = new Docker({
  socketPath: process.env.DOCKER_SOCKET_PATH || '/var/run/docker.sock',
});

const MAX_EXECUTION_TIME = parseInt(process.env.MAX_EXECUTION_TIME_MS || '5000');
const MAX_MEMORY_MB = parseInt(process.env.MAX_MEMORY_MB || '128');

interface ExecutionResult {
  output: string;
  error: string;
  exitCode: number;
}

const languageConfigs: Record<string, {
  image: string;
  compileCommand?: string;
  runCommand: string;
  extension: string;
}> = {
  python: {
    image: 'python:3.11-alpine',
    runCommand: 'python /app/code.py',
    extension: 'py',
  },
  javascript: {
    image: 'node:20-alpine',
    runCommand: 'node /app/code.js',
    extension: 'js',
  },
  java: {
    image: 'openjdk:17-alpine',
    compileCommand: 'javac /app/code.java && mv /app/*.class /app/ 2>/dev/null || true',
    runCommand: 'java -cp /app Main',
    extension: 'java',
  },
  cpp: {
    image: 'gcc:latest',
    compileCommand: 'g++ -o /app/code /app/code.cpp',
    runCommand: '/app/code',
    extension: 'cpp',
  },
  c: {
    image: 'gcc:latest',
    compileCommand: 'gcc -o /app/code /app/code.c',
    runCommand: '/app/code',
    extension: 'c',
  },
};

export async function executeCode(
  language: string,
  code: string,
  input: string = ''
): Promise<ExecutionResult> {
  const config = languageConfigs[language];
  if (!config) {
    throw new Error(`Unsupported language: ${language}`);
  }

  let container: Docker.Container | null = null;

  try {
    // Pull image if needed
    await ensureImage(config.image);

    // Create container
    container = await docker.createContainer({
      Image: config.image,
      Cmd: ['sh', '-c', 'tail -f /dev/null'], // Keep container running
      Tty: false,
      AttachStdout: true,
      AttachStderr: true,
      HostConfig: {
        Memory: MAX_MEMORY_MB * 1024 * 1024, // Convert MB to bytes
        MemorySwap: MAX_MEMORY_MB * 1024 * 1024,
        CpuQuota: 50000, // 50% CPU
        CpuPeriod: 100000,
        NetworkMode: 'none', // No network access
        AutoRemove: true,
      },
    });

    await container.start();

    // Create /app directory first
    await execInContainer(container, 'mkdir -p /app', '');

    // Write code file using tar archive
    const filename = `code.${config.extension}`;
    await writeFileToContainer(container, `/app/${filename}`, code);

    // Compile if needed
    if (config.compileCommand) {
      const compileResult = await execInContainer(
        container,
        config.compileCommand,
        ''
      );
      if (compileResult.exitCode !== 0) {
        await container.stop();
        return {
          output: '',
          error: compileResult.error || compileResult.output,
          exitCode: compileResult.exitCode,
        };
      }
    }

    // Execute code
    const result = await execInContainer(
      container,
      config.runCommand,
      input,
      MAX_EXECUTION_TIME
    );

    await container.stop();

    return {
      output: result.output,
      error: result.error,
      exitCode: result.exitCode,
    };
  } catch (error: any) {
    if (container) {
      try {
        await container.stop();
      } catch (e) {
        // Ignore stop errors
      }
    }
    throw new Error(`Execution failed: ${error.message}`);
  }
}

async function execInContainer(
  container: Docker.Container,
  command: string,
  input: string = '',
  timeout: number = MAX_EXECUTION_TIME
): Promise<ExecutionResult> {
  return new Promise(async (resolve, reject) => {
    try {
      const exec = await container.exec({
        Cmd: ['sh', '-c', command],
        AttachStdout: true,
        AttachStderr: true,
        AttachStdin: !!input,
      });

      const stream = await exec.start({ hijack: true, stdin: !!input });

      let output = '';
      let error = '';
      let timeoutId: NodeJS.Timeout | null = null;

      stream.on('data', (chunk: Buffer) => {
        const header = chunk.slice(0, 8);
        const payload = chunk.slice(8);

        if (header[0] === 1) {
          // stdout
          output += payload.toString();
        } else if (header[0] === 2) {
          // stderr
          error += payload.toString();
        }
      });

      stream.on('end', () => {
        if (timeoutId) clearTimeout(timeoutId);
        exec.inspect().then((info) => {
          resolve({
            output: output.trim(),
            error: error.trim(),
            exitCode: info.ExitCode || 0,
          });
        }).catch(reject);
      });

      stream.on('error', (err) => {
        if (timeoutId) clearTimeout(timeoutId);
        reject(err);
      });

      // Send input if provided
      if (input) {
        stream.write(input);
        stream.end();
      }

      // Timeout
      timeoutId = setTimeout(() => {
        stream.destroy();
        resolve({
          output: output.trim(),
          error: 'Execution timeout',
          exitCode: 124,
        });
      }, timeout);
    } catch (error) {
      reject(error);
    }
  });
}

async function writeFileToContainer(
  container: Docker.Container,
  filePath: string,
  content: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    const packStream = pack();
    
    // Get just the filename (without /app/ prefix)
    const filename = filePath.replace('/app/', '');
    const entry = packStream.entry({ name: filename }, content);
    entry.end();
    packStream.finalize();

    // Extract to /app directory (which should already exist)
    container.putArchive(packStream, { path: '/app' }, (err) => {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  });
}

async function ensureImage(image: string): Promise<void> {
  try {
    await docker.getImage(image).inspect();
  } catch (error) {
    // Image doesn't exist, pull it
    console.log(`Pulling image: ${image}`);
    await new Promise<void>((resolve, reject) => {
      docker.pull(image, (err: Error | null, stream: NodeJS.ReadableStream) => {
        if (err) {
          reject(err);
          return;
        }

        docker.modem.followProgress(stream, (err: Error | null, output: any) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        });
      });
    });
  }
}
