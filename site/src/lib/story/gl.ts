// Helpers for WebGL, the browser's way to draw with the graphics card.

export type Program = {
  program: WebGLProgram;
  uniform: (name: string) => WebGLUniformLocation | null;
  attribute: (name: string) => number;
};

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/**
 * Compiles every pair of shaders. The browser does this in the background when
 * it can, so the page doesn't freeze.
 */
export async function compile<Name extends string>(
  gl: WebGL2RenderingContext,
  sources: Record<Name, [string, string]>,
): Promise<Record<Name, Program>> {
  const started = Object.entries<[string, string]>(sources).map(
    ([name, pair]) => {
      const program = gl.createProgram();
      const shaders = pair.map((source, i) => {
        const shader = gl.createShader(
          i === 0 ? gl.VERTEX_SHADER : gl.FRAGMENT_SHADER,
        );
        if (!shader) throw new Error("No shader");
        gl.shaderSource(shader, `#version 300 es\n${source}`);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
        return shader;
      });
      gl.linkProgram(program);
      return { name, program, shaders };
    },
  );

  const background = gl.getExtension("KHR_parallel_shader_compile");
  if (background) {
    while (
      !gl.isContextLost() &&
      started.some(
        ({ program }) =>
          !gl.getProgramParameter(program, background.COMPLETION_STATUS_KHR),
      )
    )
      await wait(8);
  }

  return Object.fromEntries(
    started.map(({ name, program, shaders }) => {
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const why = [
          ...shaders.map((shader) => gl.getShaderInfoLog(shader)),
          gl.getProgramInfoLog(program),
        ];
        throw new Error(`The ${name} shader failed. ${why.join(" ")}`);
      }
      for (const shader of shaders) gl.deleteShader(shader);
      const places = new Map<string, WebGLUniformLocation | null>();
      const uniform = (key: string) => {
        if (!places.has(key))
          places.set(key, gl.getUniformLocation(program, key));
        return places.get(key) ?? null;
      };
      return [
        name,
        {
          program,
          uniform,
          attribute: (key: string) => gl.getAttribLocation(program, key),
        },
      ];
    }),
  ) as Record<Name, Program>;
}

export function upload(
  gl: WebGL2RenderingContext,
  data: AllowSharedBufferSource,
  target: number = gl.ARRAY_BUFFER,
) {
  const buffer = gl.createBuffer();
  gl.bindBuffer(target, buffer);
  gl.bufferData(target, data, gl.STATIC_DRAW);
  return buffer;
}
